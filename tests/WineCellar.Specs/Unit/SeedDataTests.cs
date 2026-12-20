using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using SkiaSharp;
using WineCellar.Domain;
using WineCellar.Infrastructure;
using WineCellar.Infrastructure.MasterData;

namespace WineCellar.Specs.Unit;

/// <summary>Consistency of the shipped master data (seed.v1.json and its label images).</summary>
public class SeedDataTests
{
    private static readonly SeedPackage Package = SeedPackage.LoadEmbedded();

    private static IEnumerable<SeedRegionData> AllRegions(IEnumerable<SeedRegionData> regions) =>
        regions.SelectMany(r => new[] { r }.Concat(AllRegions(r.Regions)));

    [Fact]
    public void Wines_HaveUniqueIdsAndCatalogKeys()
    {
        var wines = Package.Data.Wines;
        Assert.True(wines.Count >= 100, $"nur {wines.Count} Weine");
        Assert.Equal(wines.Count, wines.Select(w => w.Id).Distinct().Count());
        Assert.Equal(wines.Count, wines.Select(w => CatalogKey.Of(w.Producer, w.Name, w.Vintage, 750)).Distinct().Count());
    }

    [Fact]
    public void Wines_AreComplete()
    {
        var regions = AllRegions(Package.Data.Countries.SelectMany(c => c.Regions)).Select(r => r.Key).ToHashSet();
        var grapes = Package.Data.Grapes.Select(OriginName.Normalize).ToHashSet();
        foreach (var w in Package.Data.Wines)
        {
            Assert.False(string.IsNullOrWhiteSpace(w.Producer), w.Id);
            Assert.False(string.IsNullOrWhiteSpace(w.Name), w.Id);
            Assert.NotNull(w.Vintage);
            Assert.True(Enum.TryParse<WineType>(w.Type, out _), $"{w.Id}: Art {w.Type}");
            Assert.Contains(w.Region, regions);
            Assert.NotEmpty(w.Grapes);
            Assert.Equal(w.Grapes.Count, w.Grapes.Select(OriginName.Normalize).Distinct().Count());
            Assert.All(w.Grapes, g => Assert.Contains(OriginName.Normalize(g), grapes));
            if (w.From is { } from && w.Until is { } until) Assert.True(from <= until, w.Id);
        }
    }

    [Fact]
    public void Origins_HaveUniqueNamesPerCountry()
    {
        foreach (var country in Package.Data.Countries)
        {
            var regions = AllRegions(country.Regions).ToList();
            Assert.Equal(regions.Count, regions.Select(r => r.Key).Distinct().Count());
            var names = new[] { country.Name }.Concat(country.Aliases)
                .Concat(regions.SelectMany(r => new[] { r.Name }.Concat(r.Aliases))).Select(OriginName.Fold).ToList();
            Assert.Equal(names.Count, names.Distinct().Count());
        }
    }

    [Fact]
    public void Labels_AreStandardFormatJpegs()
    {
        foreach (var wine in Package.Data.Wines)
        {
            if (Package.LoadLabel(wine.Id) is not { } bytes) continue; // wines without a freely licensed picture
            using var bitmap = SKBitmap.Decode(bytes);
            Assert.NotNull(bitmap);
            Assert.Equal((900, 1200), (bitmap.Width, bitmap.Height));
        }
    }

    [Fact]
    public async Task RealSeed_RunsOnAnEmptyDatabase_AndIsIdempotent()
    {
        using var connection = new SqliteConnection("DataSource=:memory:");
        connection.Open();
        await using var db = new AppDbContext(new DbContextOptionsBuilder<AppDbContext>().UseSqlite(connection).Options);
        await db.Database.EnsureCreatedAsync();

        Assert.True(await new MasterDataSeeder(db, Package).RunAsync());
        Assert.Equal(Package.Data.Wines.Count, await db.CatalogWines.CountAsync());
        Assert.All(await db.CatalogWines.ToListAsync(), w =>
        {
            Assert.NotNull(w.CountryId);
            Assert.NotNull(w.RegionId);
            Assert.NotEmpty(w.Grapes);
        });
        var bolgheri = await db.CatalogWines.SingleAsync(w => w.Name == "Sassicaia");
        Assert.Equal("Bolgheri", bolgheri.Region!.Name);

        Assert.False(await new MasterDataSeeder(db, Package).RunAsync());
        Assert.Equal(Package.Data.Wines.Count, await db.CatalogWines.CountAsync());
    }
}
