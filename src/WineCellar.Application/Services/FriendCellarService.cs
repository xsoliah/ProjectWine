using Microsoft.EntityFrameworkCore;
using WineCellar.Domain;

namespace WineCellar.Application.Services;

public enum FriendImageKind
{
    Label,
    Back,
    Bottle
}

/// <summary>
/// Read-only view of another user: profile, cellar room, racks and wines. Every method first passes
/// <see cref="IFriendAccess"/>; only slim DTOs leave (no price, notes or archive). There is nothing that writes.
/// The own profile can be opened as well: it shows what friends would see.
/// </summary>
public class FriendCellarService(IAppDbContext db, ICurrentUser user, IFriendAccess access)
{
    /// <summary>The profile of any user, graded by relation. Strangers see name and relation only.</summary>
    public async Task<UserViewDto> GetUserAsync(string userId, CancellationToken ct = default)
    {
        var profile = await db.UserProfiles.AsNoTracking().FirstOrDefaultAsync(p => p.UserId == userId, ct)
                      ?? throw new NotFoundException("Nutzer nicht gefunden.");

        if (userId == user.UserId)
            return await FullViewAsync(profile, RelationStatus.Friends, null, isSelf: true, ct);

        var pair = Friendship.PairKeyOf(user.UserId, userId);
        var relation = await db.Friendships.AsNoTracking().FirstOrDefaultAsync(f => f.PairKey == pair, ct);
        var status = ProfileService.StatusOf(relation, user.UserId);

        return status == RelationStatus.Friends
            ? await FullViewAsync(profile, status, relation!.Id, isSelf: false, ct)
            : new UserViewDto(profile.UserId, profile.DisplayName, status, relation?.Id, false, null, null, null, null);
    }

    public async Task<FriendCellarDto> GetCellarAsync(string userId, CancellationToken ct = default)
    {
        await access.RequireCellarAccessAsync(userId, allowSelf: true, ct);

        var racks = await db.Racks.AsNoTracking()
            .Where(r => r.OwnerId == userId)
            .Include(r => r.Slots).ThenInclude(s => s.Wine)
            .ToListAsync(ct);
        var room = await db.CellarRooms.AsNoTracking().FirstOrDefaultAsync(r => r.OwnerId == userId, ct);

        var summaries = racks
            .OrderBy(r => r.Name, StringComparer.CurrentCultureIgnoreCase)
            .Select(r => new RackSummaryDto(r.Id, r.Name, r.Height, r.Width, r.Capacity, r.Slots.Count, r.Capacity - r.Slots.Count, r.Type, r.BarrelSize))
            .ToList();
        // A room is shown when racks are placed in it (a room never touched has the default size).
        var roomDto = racks.Any(r => r.IsPlaced) ? CellarRoomService.ToDto(room ?? new CellarRoom(), racks) : null;
        return new FriendCellarDto(roomDto, summaries);
    }

    public async Task<FriendRackDto> GetRackAsync(string userId, Guid rackId, CancellationToken ct = default)
    {
        await access.RequireCellarAccessAsync(userId, allowSelf: true, ct);

        var rack = await db.Racks.AsNoTracking()
                       .Include(r => r.Slots).ThenInclude(s => s.Wine)
                       .FirstOrDefaultAsync(r => r.Id == rackId && r.OwnerId == userId, ct)
                   ?? throw new NotFoundException("Regal nicht gefunden.");
        var slots = rack.Slots.OrderBy(s => s.Row).ThenBy(s => s.Column)
            .Select(s => new FriendRackSlotDto(s.Row, s.Column, new FriendRackWineDto(
                s.Wine.Id, s.Wine.Catalog.Name, s.Wine.Catalog.Producer, s.Wine.Catalog.Vintage, s.Wine.Catalog.Type,
                s.Wine.Catalog.LabelImageId is not null, s.Wine.Catalog.BottleSizeMl, s.Wine.Catalog.BottleForm)))
            .ToList();
        return new FriendRackDto(rack.Id, rack.Name, rack.Height, rack.Width, slots.Count, rack.Capacity - slots.Count, slots, rack.Type, rack.BarrelSize);
    }

    /// <summary>Wines with at least one bottle in stock.</summary>
    public async Task<IReadOnlyList<FriendWineDto>> ListWinesAsync(string userId, CancellationToken ct = default)
    {
        await access.RequireCellarAccessAsync(userId, allowSelf: true, ct);

        var wines = await db.Wines.AsNoTracking()
            
            .Where(w => w.OwnerId == userId && w.Quantity > 0)
            .OrderBy(w => w.Catalog.Name).ThenBy(w => w.Catalog.Vintage)
            .ToListAsync(ct);
        return wines.Select(ToDto).ToList();
    }

    public async Task<FriendWineDto> GetWineAsync(string userId, Guid wineId, CancellationToken ct = default)
    {
        await access.RequireCellarAccessAsync(userId, allowSelf: true, ct);
        return ToDto(await FindWineAsync(userId, wineId, ct));
    }

    /// <summary>An image of a wine of a friend, only through a wine the friend may show (owner and stock checked).</summary>
    public async Task<StoredImage> GetWineImageAsync(string userId, Guid wineId, FriendImageKind kind, CancellationToken ct = default)
    {
        await access.RequireCellarAccessAsync(userId, allowSelf: true, ct);
        var wine = await FindWineAsync(userId, wineId, ct);
        var imageId = kind switch
        {
            FriendImageKind.Label => wine.Catalog.LabelImageId,
            FriendImageKind.Back => wine.Catalog.BackImageId,
            _ => wine.Catalog.BottleImageId
        };
        return await db.StoredImages.AsNoTracking().FirstOrDefaultAsync(i => i.Id == imageId && i.OwnerId == userId, ct)
               ?? throw new NotFoundException("Bild nicht gefunden.");
    }

    private async Task<UserViewDto> FullViewAsync(UserProfile profile, RelationStatus status, Guid? friendshipId, bool isSelf, CancellationToken ct)
    {
        int? bottles = null, wines = null;
        if (profile.ShareCellar)
        {
            var stock = await db.Wines.AsNoTracking().Where(w => w.OwnerId == profile.UserId && w.Quantity > 0)
                .Select(w => w.Quantity).ToListAsync(ct);
            bottles = stock.Sum();
            wines = stock.Count;
        }
        return new UserViewDto(profile.UserId, profile.DisplayName, status, friendshipId, isSelf,
            DateTime.SpecifyKind(profile.CreatedAt, DateTimeKind.Utc), profile.ShareCellar, bottles, wines);
    }

    private async Task<Wine> FindWineAsync(string userId, Guid wineId, CancellationToken ct) =>
        await db.Wines.AsNoTracking()
            .FirstOrDefaultAsync(w => w.Id == wineId && w.OwnerId == userId && w.Quantity > 0, ct)
        ?? throw new NotFoundException("Wein nicht gefunden.");

    private static FriendWineDto ToDto(Wine w) => new(
        w.Id, w.Catalog.Name, w.Catalog.Producer, w.Catalog.Vintage, w.Catalog.Type, w.Catalog.Country?.Name, w.Catalog.Region?.Name,
        w.Catalog.Grapes.OrderBy(g => g.Position).Select(g => new WineGrapeDto(g.GrapeVarietyId, g.GrapeVariety.Name, g.Percent)).ToList(),
        w.Catalog.BottleSizeMl, w.Quantity, w.Catalog.DrinkFrom, w.Catalog.DrinkUntil, w.Catalog.DrinkPeak, w.Catalog.DrinkSpread,
        w.Catalog.LabelImageId is not null, w.Catalog.BackImageId is not null, w.Catalog.BottleImageId is not null,
        w.Catalog.BottleForm, Capture.BottleShapeJson.Deserialize(w.Catalog.BottleShapeJson));
}
