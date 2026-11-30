using Microsoft.EntityFrameworkCore;
using WineCellar.Domain;

namespace WineCellar.Application.Services;

/// <summary>Friend requests and the friend list of the current user.</summary>
public class FriendService(IAppDbContext db, ICurrentUser user, TimeProvider time)
{
    public async Task<IReadOnlyList<FriendDto>> ListAsync(CancellationToken ct = default)
    {
        var friendships = await db.Friendships.AsNoTracking()
            .Where(f => f.Status == FriendshipStatus.Accepted && (f.RequesterId == user.UserId || f.AddresseeId == user.UserId))
            .ToListAsync(ct);
        var names = await NamesAsync(friendships.Select(f => f.OtherUser(user.UserId)), ct);

        return friendships
            .Where(f => names.ContainsKey(f.OtherUser(user.UserId)))
            .Select(f => new FriendDto(f.OtherUser(user.UserId), names[f.OtherUser(user.UserId)],
                DateTime.SpecifyKind(f.AcceptedAt ?? f.CreatedAt, DateTimeKind.Utc)))
            .OrderBy(f => f.DisplayName, StringComparer.CurrentCultureIgnoreCase)
            .ToList();
    }

    public async Task<FriendRequestsDto> RequestsAsync(CancellationToken ct = default)
    {
        var open = await db.Friendships.AsNoTracking()
            .Where(f => f.Status == FriendshipStatus.Pending && (f.RequesterId == user.UserId || f.AddresseeId == user.UserId))
            .OrderByDescending(f => f.CreatedAt)
            .ToListAsync(ct);
        var names = await NamesAsync(open.Select(f => f.OtherUser(user.UserId)), ct);

        FriendRequestDto ToDto(Friendship f) =>
            new(f.Id, f.OtherUser(user.UserId), names[f.OtherUser(user.UserId)], DateTime.SpecifyKind(f.CreatedAt, DateTimeKind.Utc));
        var known = open.Where(f => names.ContainsKey(f.OtherUser(user.UserId))).ToList();
        return new FriendRequestsDto(
            known.Where(f => f.AddresseeId == user.UserId).Select(ToDto).ToList(),
            known.Where(f => f.RequesterId == user.UserId).Select(ToDto).ToList());
    }

    /// <summary>Sends a request. If the other user already asked us, both become friends at once.</summary>
    public async Task<FriendRequestResultDto> SendRequestAsync(string otherUserId, CancellationToken ct = default)
    {
        if (otherUserId == user.UserId)
            throw new DomainException("Du kannst dich nicht selbst als Freund hinzufügen.");
        if (!await db.UserProfiles.AnyAsync(p => p.UserId == otherUserId, ct))
            throw new NotFoundException("Nutzer nicht gefunden.");

        var now = time.GetUtcNow().UtcDateTime;
        var pair = Friendship.PairKeyOf(user.UserId, otherUserId);
        var existing = await db.Friendships.FirstOrDefaultAsync(f => f.PairKey == pair, ct);

        if (existing is not null)
        {
            if (existing.Status == FriendshipStatus.Accepted)
                throw new ConflictException("Ihr seid bereits befreundet.");
            if (existing.RequesterId == user.UserId)
                throw new ConflictException("Die Anfrage wurde bereits gesendet.");

            existing.Accept(now); // opposing request: both want it
            await db.SaveChangesAsync(ct);
            return new FriendRequestResultDto(RelationStatus.Friends, existing.Id);
        }

        var request = Friendship.Request(user.UserId, otherUserId, now);
        db.Friendships.Add(request);
        try
        {
            await db.SaveChangesAsync(ct);
        }
        catch (DbUpdateException)
        {
            throw new ConflictException("Zwischen euch besteht bereits eine Anfrage oder Freundschaft.");
        }
        return new FriendRequestResultDto(RelationStatus.RequestSent, request.Id);
    }

    /// <summary>Only the addressee can accept.</summary>
    public async Task AcceptAsync(Guid requestId, CancellationToken ct = default)
    {
        var request = await FindOpenAsync(requestId, addressee: true, ct);
        request.Accept(time.GetUtcNow().UtcDateTime);
        await db.SaveChangesAsync(ct);
    }

    /// <summary>Only the addressee can decline. The request is deleted; the sender is not told.</summary>
    public async Task DeclineAsync(Guid requestId, CancellationToken ct = default)
    {
        db.Friendships.Remove(await FindOpenAsync(requestId, addressee: true, ct));
        await db.SaveChangesAsync(ct);
    }

    /// <summary>Only the sender can withdraw.</summary>
    public async Task WithdrawAsync(Guid requestId, CancellationToken ct = default)
    {
        db.Friendships.Remove(await FindOpenAsync(requestId, addressee: false, ct));
        await db.SaveChangesAsync(ct);
    }

    /// <summary>Ends a friendship for both sides at once.</summary>
    public async Task RemoveFriendAsync(string otherUserId, CancellationToken ct = default)
    {
        var pair = Friendship.PairKeyOf(user.UserId, otherUserId);
        var friendship = await db.Friendships.FirstOrDefaultAsync(f => f.PairKey == pair && f.Status == FriendshipStatus.Accepted, ct)
                         ?? throw new NotFoundException("Freundschaft nicht gefunden.");
        db.Friendships.Remove(friendship);
        await db.SaveChangesAsync(ct);
    }

    private async Task<Friendship> FindOpenAsync(Guid id, bool addressee, CancellationToken ct)
    {
        var request = await db.Friendships.FirstOrDefaultAsync(f => f.Id == id && f.Status == FriendshipStatus.Pending, ct);
        var mine = request is not null && (addressee ? request.AddresseeId : request.RequesterId) == user.UserId;
        return mine ? request! : throw new NotFoundException("Anfrage nicht gefunden.");
    }

    private async Task<Dictionary<string, string>> NamesAsync(IEnumerable<string> userIds, CancellationToken ct)
    {
        var ids = userIds.Distinct().ToList();
        return await db.UserProfiles.AsNoTracking()
            .Where(p => ids.Contains(p.UserId))
            .ToDictionaryAsync(p => p.UserId, p => p.DisplayName, ct);
    }
}
