using Microsoft.EntityFrameworkCore;
using WineCellar.Domain;

namespace WineCellar.Application.Services;

/// <summary>The social profile of the current user (display name, privacy switches) and the search for other users.</summary>
public class ProfileService(IAppDbContext db, ICurrentUser user, TimeProvider time)
{
    public const int MinSearchLength = 2;
    public const int MaxSearchResults = 20;

    public async Task<ProfileDto> GetAsync(CancellationToken ct = default) =>
        ToDto(await EnsureAsync(user.UserId, null, ct));

    public async Task<ProfileDto> UpdateAsync(UpdateProfileRequest request, CancellationToken ct = default)
    {
        var profile = await EnsureAsync(user.UserId, null, ct);

        if (request.DisplayName is not null)
        {
            var name = UserProfile.CleanName(request.DisplayName);
            var key = UserProfile.Normalize(name);
            if (await db.UserProfiles.AnyAsync(p => p.NormalizedDisplayName == key && p.UserId != profile.UserId, ct))
                throw new ConflictException("Dieser Anzeigename ist bereits vergeben.");
            profile.SetDisplayName(name);
        }
        profile.ShareActivity = request.ShareActivity;
        profile.ShareCellar = request.ShareCellar;

        try
        {
            await db.SaveChangesAsync(ct);
        }
        catch (DbUpdateException)
        {
            // Someone took the name between the check and the save (unique index).
            throw new ConflictException("Dieser Anzeigename ist bereits vergeben.");
        }
        return ToDto(profile);
    }

    /// <summary>
    /// Finds users by (part of) their display name. Needs at least two characters (otherwise no hits), excludes the
    /// searcher and returns at most 20 hits with name and relation only. The e-mail address is not searchable.
    /// </summary>
    public async Task<IReadOnlyList<UserSearchResultDto>> SearchAsync(string? query, CancellationToken ct = default)
    {
        var term = query?.Trim() ?? string.Empty;
        if (term.Length < MinSearchLength) return [];

        var key = UserProfile.Normalize(term);
        var hits = await db.UserProfiles.AsNoTracking()
            .Where(p => p.UserId != user.UserId && p.NormalizedDisplayName.Contains(key))
            .OrderBy(p => p.NormalizedDisplayName)
            .Take(MaxSearchResults)
            .ToListAsync(ct);

        var ids = hits.Select(h => h.UserId).ToList();
        var relations = await db.Friendships.AsNoTracking()
            .Where(f => (f.RequesterId == user.UserId && ids.Contains(f.AddresseeId)) ||
                        (f.AddresseeId == user.UserId && ids.Contains(f.RequesterId)))
            .ToListAsync(ct);

        return hits.Select(h =>
        {
            var relation = relations.FirstOrDefault(f => f.Involves(h.UserId));
            return new UserSearchResultDto(h.UserId, h.DisplayName, StatusOf(relation, user.UserId), relation?.Id);
        }).ToList();
    }

    /// <summary>
    /// Returns the profile of the user and creates it on first use. <paramref name="seed"/> (e.g. the e-mail address)
    /// only gives the starting name - the part before "@" - and is never shown elsewhere.
    /// </summary>
    public async Task<UserProfile> EnsureAsync(string userId, string? seed, CancellationToken ct = default)
    {
        var existing = await db.UserProfiles.FirstOrDefaultAsync(p => p.UserId == userId, ct);
        if (existing is not null) return existing;

        for (var attempt = 0; ; attempt++)
        {
            var profile = new UserProfile { UserId = userId, CreatedAt = time.GetUtcNow().UtcDateTime };
            profile.SetDisplayName(await FreeNameAsync(DefaultNameFrom(seed), ct));
            db.UserProfiles.Add(profile);
            try
            {
                await db.SaveChangesAsync(ct);
                return profile;
            }
            catch (DbUpdateException) when (attempt < 2)
            {
                // A parallel request created the profile (or took the name): drop ours and look again.
                db.UserProfiles.Remove(profile); // an added entity that never got saved is simply detached
                var created = await db.UserProfiles.FirstOrDefaultAsync(p => p.UserId == userId, ct);
                if (created is not null) return created;
            }
        }
    }

    /// <summary>Starting name from an e-mail address or user name: allowed characters of the part before "@", at least 3.</summary>
    public static string DefaultNameFrom(string? seed)
    {
        var local = (seed ?? string.Empty).Split('@')[0];
        var clean = new string(local.Where(UserProfile.IsAllowed).ToArray()).Trim();
        if (clean.Length > UserProfile.MaxNameLength - 5) clean = clean[..(UserProfile.MaxNameLength - 5)].TrimEnd();
        return clean.Length >= UserProfile.MinNameLength ? clean : "Weinfreund";
    }

    private async Task<string> FreeNameAsync(string wanted, CancellationToken ct)
    {
        var name = wanted;
        for (var i = 2; await db.UserProfiles.AnyAsync(p => p.NormalizedDisplayName == UserProfile.Normalize(name), ct); i++)
            name = $"{wanted} {i}";
        return name;
    }

    internal static RelationStatus StatusOf(Friendship? relation, string me) => relation switch
    {
        null => RelationStatus.None,
        { Status: FriendshipStatus.Accepted } => RelationStatus.Friends,
        _ when relation.RequesterId == me => RelationStatus.RequestSent,
        _ => RelationStatus.RequestReceived
    };

    private static ProfileDto ToDto(UserProfile p) => new(p.UserId, p.DisplayName, p.ShareActivity, p.ShareCellar);
}
