using Microsoft.EntityFrameworkCore;
using WineCellar.Domain;

namespace WineCellar.Application.Services;

/// <summary>The feed of the activities of the current user's friends.</summary>
public class FeedService(IAppDbContext db, ICurrentUser user, IFriendAccess access)
{
    public const int PageSize = 20;

    /// <summary>
    /// One page, newest first. Only activities of confirmed friends who share their activity, never the user's own.
    /// Keyset paging ((time, id) of the last entry) so new activities do not shift or repeat entries while loading more.
    /// </summary>
    public async Task<FeedPageDto> GetAsync(DateTime? before = null, Guid? beforeId = null, CancellationToken ct = default)
    {
        var me = user.UserId;
        var friendIds = db.Friendships
            .Where(f => f.Status == FriendshipStatus.Accepted && (f.RequesterId == me || f.AddresseeId == me))
            .Select(f => f.RequesterId == me ? f.AddresseeId : f.RequesterId);

        var query = from e in db.FeedEvents.AsNoTracking()
                    join p in db.UserProfiles.AsNoTracking() on e.OwnerId equals p.UserId
                    where p.ShareActivity && friendIds.Contains(e.OwnerId)
                    select new { Event = e, p.DisplayName };

        if (before is { } at)
        {
            var cursorTime = DateTime.SpecifyKind(at, DateTimeKind.Utc);
            var cursorId = beforeId ?? Guid.Empty;
            query = query.Where(x => x.Event.CreatedAt < cursorTime ||
                                     (x.Event.CreatedAt == cursorTime && x.Event.Id.CompareTo(cursorId) < 0));
        }

        var rows = await query
            .OrderByDescending(x => x.Event.CreatedAt).ThenByDescending(x => x.Event.Id)
            .Take(PageSize + 1)
            .ToListAsync(ct);

        var page = rows.Take(PageSize).ToList();
        var last = page.LastOrDefault();
        var next = rows.Count > PageSize && last is not null
            ? new FeedCursorDto(DateTime.SpecifyKind(last.Event.CreatedAt, DateTimeKind.Utc), last.Event.Id)
            : null;

        return new FeedPageDto(page.Select(x => ToDto(x.Event, x.DisplayName)).ToList(), next);
    }

    /// <summary>The label image of an activity of a friend; only when friends and the friend shares activities.</summary>
    public async Task<StoredImage> GetEventImageAsync(string ownerId, Guid eventId, CancellationToken ct = default)
    {
        var profile = await access.RequireFriendAsync(ownerId, ct: ct);
        if (!profile.ShareActivity) throw new NotFoundException("Bild nicht gefunden.");

        var imageId = await db.FeedEvents.AsNoTracking()
            .Where(e => e.Id == eventId && e.OwnerId == ownerId)
            .Select(e => e.LabelImageId)
            .FirstOrDefaultAsync(ct);
        return await db.StoredImages.AsNoTracking()
                   .FirstOrDefaultAsync(i => i.Id == imageId && i.OwnerId == ownerId, ct)
               ?? throw new NotFoundException("Bild nicht gefunden.");
    }

    private static FeedItemDto ToDto(FeedEvent e, string displayName) => new(
        e.Id, e.OwnerId, displayName, e.Kind, e.Quantity, e.Rating, e.WineName, e.Producer, e.Vintage, e.WineType,
        e.OriginText, e.LabelImageId is not null, DateTime.SpecifyKind(e.CreatedAt, DateTimeKind.Utc));
}
