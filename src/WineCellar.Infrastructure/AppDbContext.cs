using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using WineCellar.Application;
using WineCellar.Domain;

namespace WineCellar.Infrastructure;

public class AppDbContext(DbContextOptions<AppDbContext> options)
    : IdentityDbContext<AppUser>(options), IAppDbContext
{
    public DbSet<Wine> Wines => Set<Wine>();
    public DbSet<CatalogWine> CatalogWines => Set<CatalogWine>();
    public DbSet<ConsumptionRecord> ConsumptionRecords => Set<ConsumptionRecord>();
    public DbSet<Country> Countries => Set<Country>();
    public DbSet<Region> Regions => Set<Region>();
    public DbSet<OriginAlias> OriginAliases => Set<OriginAlias>();
    public DbSet<GrapeVariety> GrapeVarieties => Set<GrapeVariety>();
    public DbSet<WineGrape> WineGrapes => Set<WineGrape>();
    public DbSet<Rack> Racks => Set<Rack>();
    public DbSet<RackSlot> RackSlots => Set<RackSlot>();
    public DbSet<CellarRoom> CellarRooms => Set<CellarRoom>();
    public DbSet<StoredImage> StoredImages => Set<StoredImage>();
    public DbSet<CaptureDraft> CaptureDrafts => Set<CaptureDraft>();
    public DbSet<CaptureUsage> CaptureUsages => Set<CaptureUsage>();
    public DbSet<ShelfPhoto> ShelfPhotos => Set<ShelfPhoto>();
    public DbSet<Tasting> Tastings => Set<Tasting>();
    public DbSet<WatchlistEntry> WatchlistEntries => Set<WatchlistEntry>();
    public DbSet<TastingGrape> TastingGrapes => Set<TastingGrape>();
    public DbSet<UserProfile> UserProfiles => Set<UserProfile>();
    public DbSet<Friendship> Friendships => Set<Friendship>();
    public DbSet<FeedEvent> FeedEvents => Set<FeedEvent>();
    public DbSet<MasterData.SeedHistory> SeedHistory => Set<MasterData.SeedHistory>();

    /// <summary>Profile (up to 64 points) and outline (up to 100 points) as JSON.</summary>
    private const int BottleShapeJsonMaxLength = 8000;

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        builder.Entity<MasterData.SeedHistory>(e =>
        {
            e.ToTable("SeedHistory");
            e.HasKey(x => x.Name);
            e.Property(x => x.Name).HasMaxLength(100);
        });

        builder.Entity<CatalogWine>(e =>
        {
            e.ToTable("catalog_wines");
            e.HasKey(x => x.Id);
            e.Property(x => x.Id).ValueGeneratedNever();
            e.Property(x => x.NormalizedKey).IsRequired().HasMaxLength(CatalogKey.MaxLength);
            e.HasIndex(x => x.NormalizedKey).IsUnique();
            e.Property(x => x.Barcode).HasMaxLength(14);
            e.HasIndex(x => x.Barcode);
            e.Property(x => x.Name).IsRequired().HasMaxLength(200);
            e.HasIndex(x => x.Name);
            e.Property(x => x.Producer).HasMaxLength(200);
            e.Property(x => x.UpdatedBy).HasMaxLength(450);
            // Images: plain ids without FK (see stored_images); the services delete them themselves.
            e.HasIndex(x => x.LabelImageId);
            e.Property(x => x.LabelCornersJson).HasMaxLength(1000);
            e.Property(x => x.BackCornersJson).HasMaxLength(1000);
            e.Property(x => x.BottleShapeJson).HasMaxLength(BottleShapeJsonMaxLength);
            e.Property(x => x.Type).HasConversion<string>().HasMaxLength(20);
            e.Property(x => x.BottleForm).HasConversion<string>().HasMaxLength(20);
            // Origin: deleting a used country/region is refused (Restrict).
            e.HasOne(x => x.Country).WithMany().HasForeignKey(x => x.CountryId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.Region).WithMany().HasForeignKey(x => x.RegionId).OnDelete(DeleteBehavior.Restrict);
            e.Navigation(x => x.Country).AutoInclude();
            e.Navigation(x => x.Region).AutoInclude();
            e.HasMany(x => x.Grapes).WithOne().HasForeignKey(g => g.CatalogWineId).OnDelete(DeleteBehavior.Cascade);
            e.Navigation(x => x.Grapes).AutoInclude();
        });

        builder.Entity<Wine>(e =>
        {
            e.ToTable("wines");
            e.HasKey(x => x.Id);
            e.Property(x => x.Id).ValueGeneratedNever();
            e.Property(x => x.OwnerId).IsRequired().HasMaxLength(450);
            e.Property(x => x.Notes).HasMaxLength(4000);
            e.Property(x => x.Quantity);
            e.Property(x => x.PurchasePrice).HasPrecision(10, 2);

            // One cellar entry per user and catalog wine.
            e.HasIndex(x => new { x.OwnerId, x.CatalogWineId }).IsUnique();
            e.HasOne(x => x.Catalog).WithMany().HasForeignKey(x => x.CatalogWineId).OnDelete(DeleteBehavior.Restrict);
            e.Navigation(x => x.Catalog).AutoInclude();

            e.HasOne<AppUser>().WithMany().HasForeignKey(x => x.OwnerId).OnDelete(DeleteBehavior.Cascade);
            e.HasMany(x => x.Records).WithOne(r => r.Wine).HasForeignKey(r => r.WineId).OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<Country>(e =>
        {
            e.ToTable("countries");
            e.HasKey(x => x.Id);
            e.Property(x => x.Id).ValueGeneratedNever();
            e.Property(x => x.OwnerId).IsRequired().HasMaxLength(450);
            e.Property(x => x.Name).IsRequired().HasMaxLength(Country.MaxNameLength);
            e.Property(x => x.NormalizedName).IsRequired().HasMaxLength(Country.MaxNameLength);
            e.HasIndex(x => x.NormalizedName);
            // Shared list: OwnerId only records who created it; no FK, the entry outlives its creator.
            e.HasMany(x => x.Regions).WithOne(r => r.Country).HasForeignKey(r => r.CountryId).OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<GrapeVariety>(e =>
        {
            e.ToTable("grape_varieties");
            e.HasKey(x => x.Id);
            e.Property(x => x.Id).ValueGeneratedNever();
            e.Property(x => x.OwnerId).IsRequired().HasMaxLength(450);
            e.Property(x => x.Name).IsRequired().HasMaxLength(GrapeVariety.MaxNameLength);
            e.Property(x => x.NormalizedName).IsRequired().HasMaxLength(GrapeVariety.MaxNameLength);
            e.HasIndex(x => x.NormalizedName);
            // Shared list: OwnerId only records who created it; no FK, the entry outlives its creator.
        });

        builder.Entity<WineGrape>(e =>
        {
            e.ToTable("wine_grapes");
            // One entry per wine and variety: the same grape cannot appear twice in a wine.
            e.HasKey(x => new { x.CatalogWineId, x.GrapeVarietyId });
            e.HasOne(x => x.GrapeVariety).WithMany().HasForeignKey(x => x.GrapeVarietyId).OnDelete(DeleteBehavior.Restrict);
            e.Navigation(x => x.GrapeVariety).AutoInclude();
        });

        builder.Entity<Region>(e =>
        {
            e.ToTable("regions");
            e.HasKey(x => x.Id);
            e.Property(x => x.Id).ValueGeneratedNever();
            e.Property(x => x.OwnerId).IsRequired().HasMaxLength(450);
            e.Property(x => x.Name).IsRequired().HasMaxLength(Region.MaxNameLength);
            e.Property(x => x.NormalizedName).IsRequired().HasMaxLength(Region.MaxNameLength);
            // Not unique in the database: formerly private lists are merged after the migration (CatalogMerger);
            // the service keeps names unique per country.
            e.HasIndex(x => new { x.CountryId, x.NormalizedName });
            // A parent cannot be deleted while children exist (the service deletes bottom-up).
            e.HasOne(x => x.Parent).WithMany().HasForeignKey(x => x.ParentRegionId).OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<OriginAlias>(e =>
        {
            e.ToTable("origin_aliases");
            e.HasKey(x => x.Id);
            e.Property(x => x.Id).ValueGeneratedNever();
            e.Property(x => x.OwnerId).IsRequired().HasMaxLength(450);
            e.Property(x => x.Name).IsRequired().HasMaxLength(Region.MaxNameLength);
            e.Property(x => x.NormalizedName).IsRequired().HasMaxLength(Region.MaxNameLength);
            e.HasIndex(x => new { x.CountryId, x.NormalizedName });
            // Uniqueness is checked by the service. Region aliases are removed together with their region by the
            // service (no cascade: SQL Server would see two cascade paths via the country).
            e.HasOne<Country>().WithMany().HasForeignKey(x => x.CountryId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne<Region>().WithMany().HasForeignKey(x => x.RegionId).OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<Rack>(e =>
        {
            e.ToTable("racks");
            e.HasKey(x => x.Id);
            e.Property(x => x.Id).ValueGeneratedNever();
            e.Property(x => x.OwnerId).IsRequired().HasMaxLength(450);
            e.Property(x => x.Name).IsRequired().HasMaxLength(Rack.MaxNameLength);
            e.Property(x => x.NormalizedName).IsRequired().HasMaxLength(Rack.MaxNameLength);
            e.Ignore(x => x.Capacity);
            e.Property(x => x.Type).HasConversion<string>().HasMaxLength(20);
            e.Property(x => x.BarrelSize).HasConversion<string>().HasMaxLength(20);
            e.HasIndex(x => new { x.OwnerId, x.NormalizedName }).IsUnique();
            e.HasOne<AppUser>().WithMany().HasForeignKey(x => x.OwnerId).OnDelete(DeleteBehavior.Cascade);
            // Deleting a rack frees its slots; the wines stay (their bottles are then not placed).
            // ClientCascade: slots are removed by EF (RackService loads them). A database cascade would give
            // SQL Server two cascade paths to rack_slots (user -> wine -> slot and user -> rack -> slot).
            e.HasMany(x => x.Slots).WithOne(s => s.Rack).HasForeignKey(s => s.RackId).OnDelete(DeleteBehavior.ClientCascade);
        });

        builder.Entity<RackSlot>(e =>
        {
            e.ToTable("rack_slots");
            e.HasKey(x => x.Id);
            e.Property(x => x.Id).ValueGeneratedNever();
            e.Property(x => x.OwnerId).IsRequired().HasMaxLength(450);
            // One bottle per slot, guaranteed by the database (also for concurrent requests).
            e.HasIndex(x => new { x.RackId, x.Row, x.Column }).IsUnique();
            e.HasIndex(x => x.OwnerId);
            // No FK OwnerId -> AppUser: SQL Server refuses multiple cascade paths; slots go with rack or wine.
            e.HasOne(x => x.Wine).WithMany(w => w.Slots).HasForeignKey(x => x.WineId).OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<CellarRoom>(e =>
        {
            e.ToTable("cellar_rooms");
            e.HasKey(x => x.OwnerId);
            e.Property(x => x.OwnerId).HasMaxLength(450);
            e.HasOne<AppUser>().WithMany().HasForeignKey(x => x.OwnerId).OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<StoredImage>(e =>
        {
            e.ToTable("stored_images");
            e.HasKey(x => x.Id);
            e.Property(x => x.Id).ValueGeneratedNever();
            e.Property(x => x.OwnerId).IsRequired().HasMaxLength(450);
            e.Property(x => x.ContentType).IsRequired().HasMaxLength(50);
            e.Property(x => x.Data).IsRequired();
            e.HasIndex(x => x.OwnerId);
            e.HasOne<AppUser>().WithMany().HasForeignKey(x => x.OwnerId).OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<CaptureDraft>(e =>
        {
            e.ToTable("capture_drafts");
            e.HasKey(x => x.Id);
            e.Property(x => x.Id).ValueGeneratedNever();
            e.Property(x => x.OwnerId).IsRequired().HasMaxLength(450);
            e.Property(x => x.Status).HasConversion<string>().HasMaxLength(20);
            e.Property(x => x.Target).HasConversion<string>().HasMaxLength(20).HasDefaultValue(CaptureTarget.Cellar);
            e.Property(x => x.UserNote).HasMaxLength(CaptureDraft.MaxNoteLength);
            e.Property(x => x.Barcode).HasMaxLength(14);
            e.Property(x => x.LabelCornersJson).HasMaxLength(1000);
            e.Property(x => x.BottleShapeJson).HasMaxLength(BottleShapeJsonMaxLength);
            e.Property(x => x.Error).HasMaxLength(1000);
            // Optimistic concurrency: claiming (Pending -> Researching) and discarding cannot overlap unnoticed.
            e.Property(x => x.Version).IsConcurrencyToken();
            e.HasIndex(x => new { x.Status, x.CreatedAt });
            e.HasIndex(x => new { x.OwnerId, x.CreatedAt });
            e.HasOne<AppUser>().WithMany().HasForeignKey(x => x.OwnerId).OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<ShelfPhoto>(e =>
        {
            e.ToTable("shelf_photos");
            e.HasKey(x => x.Id);
            e.Property(x => x.Id).ValueGeneratedNever();
            e.Property(x => x.OwnerId).IsRequired().HasMaxLength(450);
            e.Property(x => x.SlotsJson).IsRequired().HasMaxLength(4000);
            e.Property(x => x.Barcode).HasMaxLength(14);
            // Idempotent upload: one entry per device id and owner.
            e.HasIndex(x => new { x.OwnerId, x.ClientId }).IsUnique();
            e.HasOne<AppUser>().WithMany().HasForeignKey(x => x.OwnerId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne<Rack>().WithMany().HasForeignKey(x => x.RackId).OnDelete(DeleteBehavior.ClientSetNull); // SQL Server: no second cascade path; RackService clears it
        });

        builder.Entity<CaptureUsage>(e =>
        {
            e.ToTable("capture_usage");
            e.HasKey(x => new { x.OwnerId, x.Day });
            e.Property(x => x.OwnerId).HasMaxLength(450);
            e.Property(x => x.Count).IsConcurrencyToken();
            e.HasOne<AppUser>().WithMany().HasForeignKey(x => x.OwnerId).OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<Tasting>(e =>
        {
            e.ToTable("tastings");
            e.HasKey(x => x.Id);
            e.Property(x => x.Id).ValueGeneratedNever();
            e.Property(x => x.OwnerId).IsRequired().HasMaxLength(450);
            e.Property(x => x.Producer).HasMaxLength(Tasting.MaxTextLength);
            e.Property(x => x.Name).HasMaxLength(Tasting.MaxTextLength);
            e.Property(x => x.AlcoholPercent).HasPrecision(4, 1);
            e.Property(x => x.Type).HasConversion<string>().HasMaxLength(20);
            e.Property(x => x.Note).HasMaxLength(Tasting.MaxNoteLength);
            e.HasIndex(x => new { x.OwnerId, x.TastedAt });
            e.HasOne<CatalogWine>().WithMany().HasForeignKey(x => x.CatalogWineId).OnDelete(DeleteBehavior.SetNull);
            e.HasOne<AppUser>().WithMany().HasForeignKey(x => x.OwnerId).OnDelete(DeleteBehavior.Cascade);
            e.HasMany(x => x.Grapes).WithOne().HasForeignKey(x => x.TastingId).OnDelete(DeleteBehavior.Cascade);
            e.Navigation(x => x.Grapes).AutoInclude();
        });

        builder.Entity<WatchlistEntry>(e =>
        {
            e.ToTable("watchlist_entries");
            e.HasKey(x => x.Id);
            e.Property(x => x.Id).ValueGeneratedNever();
            e.Property(x => x.OwnerId).IsRequired().HasMaxLength(450);
            e.Property(x => x.Note).HasMaxLength(WatchlistEntry.MaxNoteLength);
            e.HasIndex(x => new { x.OwnerId, x.CatalogWineId }).IsUnique();
            e.HasOne(x => x.Catalog).WithMany().HasForeignKey(x => x.CatalogWineId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne<AppUser>().WithMany().HasForeignKey(x => x.OwnerId).OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<TastingGrape>(e =>
        {
            e.ToTable("tasting_grapes");
            e.HasKey(x => new { x.TastingId, x.GrapeVarietyId });
            e.HasOne(x => x.GrapeVariety).WithMany().HasForeignKey(x => x.GrapeVarietyId).OnDelete(DeleteBehavior.Restrict);
            e.Navigation(x => x.GrapeVariety).AutoInclude();
        });

        builder.Entity<UserProfile>(e =>
        {
            e.ToTable("user_profiles");
            e.HasKey(x => x.UserId);
            e.Property(x => x.UserId).HasMaxLength(450);
            e.Property(x => x.DisplayName).IsRequired().HasMaxLength(UserProfile.MaxNameLength);
            e.Property(x => x.NormalizedDisplayName).IsRequired().HasMaxLength(UserProfile.MaxNameLength);
            e.HasIndex(x => x.NormalizedDisplayName).IsUnique();
            e.HasOne<AppUser>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<Friendship>(e =>
        {
            e.ToTable("friendships");
            e.HasKey(x => x.Id);
            e.Property(x => x.Id).ValueGeneratedNever();
            e.Property(x => x.RequesterId).IsRequired().HasMaxLength(450);
            e.Property(x => x.AddresseeId).IsRequired().HasMaxLength(450);
            e.Property(x => x.PairKey).IsRequired().HasMaxLength(910);
            e.Property(x => x.Status).HasConversion<string>().HasMaxLength(20);
            // One relation per unordered pair of users: no duplicate and no opposing request.
            e.HasIndex(x => x.PairKey).IsUnique();
            e.HasIndex(x => x.AddresseeId);
            // SQL Server allows only one cascade path to the user: the requester side cascades, the addressee side is
            // removed by AccountCleanupService (see there).
            e.HasOne<AppUser>().WithMany().HasForeignKey(x => x.RequesterId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne<AppUser>().WithMany().HasForeignKey(x => x.AddresseeId).OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<FeedEvent>(e =>
        {
            e.ToTable("feed_events");
            e.HasKey(x => x.Id);
            e.Property(x => x.Id).ValueGeneratedNever();
            e.Property(x => x.OwnerId).IsRequired().HasMaxLength(450);
            e.Property(x => x.Kind).HasConversion<string>().HasMaxLength(20);
            e.Property(x => x.WineType).HasConversion<string>().HasMaxLength(20);
            e.Property(x => x.WineName).IsRequired().HasMaxLength(FeedEvent.MaxTextLength);
            e.Property(x => x.Producer).HasMaxLength(FeedEvent.MaxTextLength);
            e.Property(x => x.OriginText).HasMaxLength(FeedEvent.MaxTextLength * 2);
            // WineId, ConsumptionRecordId, TastingId and LabelImageId are plain ids without FK: the activity outlives them.
            e.HasIndex(x => new { x.OwnerId, x.CreatedAt });
            e.HasIndex(x => x.ConsumptionRecordId);
            e.HasIndex(x => x.TastingId);
            e.HasOne<AppUser>().WithMany().HasForeignKey(x => x.OwnerId).OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<ConsumptionRecord>(e =>
        {
            e.ToTable("consumption_records");
            e.HasKey(x => x.Id);
            e.Property(x => x.Id).ValueGeneratedNever();
            e.Property(x => x.OwnerId).IsRequired().HasMaxLength(450);
            e.Property(x => x.Kind).HasConversion<string>().HasMaxLength(20);
            e.Property(x => x.Counterparty).HasMaxLength(200);
            e.Property(x => x.TastingNote).HasMaxLength(4000);
            e.Property(x => x.Price).HasPrecision(10, 2);

            e.HasIndex(x => new { x.OwnerId, x.Date });
        });
    }
}
