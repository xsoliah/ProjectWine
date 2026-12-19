using Microsoft.EntityFrameworkCore;

namespace WineCellar.Application.Services;

/// <summary>
/// Removes the social data of a user whose account is being deleted: friendships and requests in both directions,
/// the profile, the activities and the watchlist. Run before the user row is deleted (SQL Server allows only one cascade path to the
/// user, so the addressee side of a friendship cannot cascade).
/// </summary>
public class AccountCleanupService(IAppDbContext db)
{
    public async Task RemoveSocialDataAsync(string userId, CancellationToken ct = default)
    {
        db.Friendships.RemoveRange(await db.Friendships.Where(f => f.RequesterId == userId || f.AddresseeId == userId).ToListAsync(ct));
        db.FeedEvents.RemoveRange(await db.FeedEvents.Where(e => e.OwnerId == userId).ToListAsync(ct));
        db.WatchlistEntries.RemoveRange(await db.WatchlistEntries.Where(e => e.OwnerId == userId).ToListAsync(ct));
        db.UserProfiles.RemoveRange(await db.UserProfiles.Where(p => p.UserId == userId).ToListAsync(ct));
        await db.SaveChangesAsync(ct);
    }
}
