using Microsoft.EntityFrameworkCore;
using WineCellar.Domain;

namespace WineCellar.Application.Services;

/// <summary>
/// The single gate for reading another user's data: only confirmed friends get through, everyone else gets "not found"
/// (which reveals nothing). All friend services and endpoints go through it; an owner id from a URL is never used unchecked.
/// </summary>
public interface IFriendAccess
{
    /// <summary>The profile of the other user when confirmed friends (or, with <paramref name="allowSelf"/>, the current user); otherwise <see cref="NotFoundException"/>.</summary>
    Task<UserProfile> RequireFriendAsync(string otherUserId, bool allowSelf = false, CancellationToken ct = default);

    /// <summary>Like <see cref="RequireFriendAsync"/>, and the owner must have shared the cellar.</summary>
    Task<UserProfile> RequireCellarAccessAsync(string otherUserId, bool allowSelf = false, CancellationToken ct = default);
}

public class FriendAccess(IAppDbContext db, ICurrentUser user) : IFriendAccess
{
    private const string NotFound = "Nutzer nicht gefunden.";

    public async Task<UserProfile> RequireFriendAsync(string otherUserId, bool allowSelf = false, CancellationToken ct = default)
    {
        if (string.IsNullOrEmpty(otherUserId)) throw new NotFoundException(NotFound);

        if (otherUserId != user.UserId)
        {
            var pair = Friendship.PairKeyOf(user.UserId, otherUserId);
            var friends = await db.Friendships.AsNoTracking()
                .AnyAsync(f => f.PairKey == pair && f.Status == FriendshipStatus.Accepted, ct);
            if (!friends) throw new NotFoundException(NotFound);
        }
        else if (!allowSelf)
        {
            throw new NotFoundException(NotFound);
        }

        return await db.UserProfiles.AsNoTracking().FirstOrDefaultAsync(p => p.UserId == otherUserId, ct)
               ?? throw new NotFoundException(NotFound);
    }

    public async Task<UserProfile> RequireCellarAccessAsync(string otherUserId, bool allowSelf = false, CancellationToken ct = default)
    {
        var profile = await RequireFriendAsync(otherUserId, allowSelf, ct);
        if (!profile.ShareCellar) throw new NotFoundException(NotFound);
        return profile;
    }
}
