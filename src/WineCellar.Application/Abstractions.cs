using Microsoft.EntityFrameworkCore;
using WineCellar.Domain;

namespace WineCellar.Application;

public interface ICurrentUser
{
    /// <summary>Id of the authenticated user. Every query is scoped to it.</summary>
    string UserId { get; }
}

public interface IAppDbContext
{
    DbSet<Wine> Wines { get; }
    DbSet<CatalogWine> CatalogWines { get; }
    DbSet<ConsumptionRecord> ConsumptionRecords { get; }
    DbSet<Country> Countries { get; }
    DbSet<Region> Regions { get; }
    DbSet<OriginAlias> OriginAliases { get; }
    DbSet<GrapeVariety> GrapeVarieties { get; }
    DbSet<WineGrape> WineGrapes { get; }
    DbSet<Rack> Racks { get; }
    DbSet<RackSlot> RackSlots { get; }
    DbSet<CellarRoom> CellarRooms { get; }
    DbSet<StoredImage> StoredImages { get; }
    DbSet<CaptureDraft> CaptureDrafts { get; }
    DbSet<CaptureUsage> CaptureUsages { get; }
    DbSet<ShelfPhoto> ShelfPhotos { get; }
    DbSet<Tasting> Tastings { get; }
    DbSet<WatchlistEntry> WatchlistEntries { get; }
    DbSet<TastingGrape> TastingGrapes { get; }
    DbSet<UserProfile> UserProfiles { get; }
    DbSet<Friendship> Friendships { get; }
    DbSet<FeedEvent> FeedEvents { get; }
    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
}

/// <summary>Looks up product data for a barcode in an external database.</summary>
public interface IBarcodeLookup
{
    /// <summary>Returns null when the barcode is unknown or the service is unavailable.</summary>
    Task<WineDraft?> LookupAsync(string barcode, CancellationToken cancellationToken);
}

/// <summary>Rates how well a cut-out label image suits the catalog (sharpness, resolution, crop, glare), 0..100.</summary>
public interface ILabelQualityRater
{
    /// <summary>The model's score, or null when the rating service is not available.</summary>
    Task<int?> RateAsync(byte[] image, string contentType, CancellationToken cancellationToken);
}
