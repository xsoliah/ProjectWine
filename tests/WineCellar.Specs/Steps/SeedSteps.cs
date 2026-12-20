using Microsoft.EntityFrameworkCore;
using Reqnroll;
using WineCellar.Domain;
using WineCellar.Infrastructure.MasterData;
using WineCellar.Specs.Support;

namespace WineCellar.Specs.Steps;

[Binding]
public class SeedSteps(TestWorld world)
{
    private static readonly byte[] SeedLabel = [0xFF, 0xD8, 0xFF, 0xE0, 1, 2, 3];

    private SeedData _data = Fixture();
    private Exception? _importError;
    private int[] _snapshot = [];
    private DateTime _appliedAt;

    private static SeedData Fixture() => new()
    {
        Version = 1,
        Countries =
        [
            new SeedCountryData
            {
                Key = "it", Name = "Italien", Aliases = ["Italy", "Italia"],
                Regions =
                [
                    new SeedRegionData
                    {
                        Key = "toskana", Name = "Toskana", Aliases = ["Tuscany", "Toscana"],
                        Regions = [new SeedRegionData { Key = "bolgheri", Name = "Bolgheri" }]
                    }
                ]
            }
        ],
        Grapes = ["Cabernet Sauvignon", "Cabernet Franc", "Sangiovese"],
        Wines =
        [
            new SeedWineData
            {
                Id = "sassicaia", Producer = "Tenuta San Guido", Name = "Sassicaia", Vintage = 2019, Type = "Red",
                Region = "bolgheri", Grapes = ["Cabernet Sauvignon", "Cabernet Franc"], From = 2025, Until = 2050
            },
            new SeedWineData
            {
                Id = "tignanello", Producer = "Marchesi Antinori", Name = "Tignanello", Vintage = 2019, Type = "Red",
                Region = "toskana", Grapes = ["Sangiovese"], From = 2024, Until = 2045
            }
        ]
    };

    private MasterDataSeeder Seeder() =>
        new(world.Db, new SeedPackage(_data, id => id == "sassicaia" ? SeedLabel : null));

    private async Task<CatalogWine> WineAsync(string name) =>
        await world.Db.CatalogWines.AsNoTracking().SingleAsync(w => w.Name == name);

    // ----- Given -----

    [Given(@"der Grundbestand ist noch nicht eingespielt")]
    public void GivenNotImported() => _data = Fixture();

    [Given(@"der Grundbestand ist eingespielt")]
    public async Task GivenImported() => await Seeder().RunAsync();

    [Given(@"der Grundbestand enthält am Ende einen fehlerhaften Wein")]
    public void GivenBrokenSeed() =>
        _data.Wines.Add(new SeedWineData { Id = "kaputt", Name = "Kaputt", Region = "toskana", Grapes = ["Unbekannt"] });

    [Given(@"ich merke mir den Datenbestand")]
    public async Task GivenSnapshot()
    {
        _snapshot = await CountsAsync();
        _appliedAt = (await world.Db.SeedHistory.AsNoTracking().SingleAsync()).AppliedAt;
    }

    [Given(@"es gibt den Katalogwein ""([^""]*)"" ""([^""]*)"" (\d+) mit eigenem Etikett und dem Trinkfenster (\d+) bis (\d+)")]
    public async Task GivenOwnWine(string producer, string name, int vintage, int from, int until)
    {
        await world.LoginAsync("anna");
        var image = new StoredImage { OwnerId = "anna", Data = [9, 9, 9] };
        world.Db.StoredImages.Add(image);
        var wine = NewWine(producer, name, vintage);
        (wine.DrinkFrom, wine.DrinkUntil, wine.LabelImageId, wine.LabelScore) = (from, until, image.Id, 77);
        world.Db.CatalogWines.Add(wine);
        await world.Db.SaveChangesAsync();
    }

    [Given(@"es gibt den Katalogwein ""([^""]*)"" ""([^""]*)"" (\d+) ohne Etikett")]
    public async Task GivenWineWithoutLabel(string producer, string name, int vintage)
    {
        world.Db.CatalogWines.Add(NewWine(producer, name, vintage));
        await world.Db.SaveChangesAsync();
    }

    private static CatalogWine NewWine(string producer, string name, int vintage)
    {
        var wine = new CatalogWine();
        wine.SetIdentity(producer, name, vintage, 750);
        return wine;
    }

    [Given(@"es gibt das Land ""([^""]*)""")]
    public async Task GivenCountry(string name)
    {
        var country = new Country { OwnerId = "anna" };
        country.Rename(name);
        world.Db.Countries.Add(country);
        await world.Db.SaveChangesAsync();
    }

    [Given(@"es gibt in Italien die Region ""([^""]*)""")]
    public async Task GivenRegion(string name)
    {
        var country = new Country { OwnerId = "anna" };
        country.Rename("Italien");
        var region = new Region { OwnerId = "anna", CountryId = country.Id };
        region.Rename(name);
        world.Db.Countries.Add(country);
        world.Db.Regions.Add(region);
        await world.Db.SaveChangesAsync();
    }

    [Given(@"es gibt die Rebsorte ""([^""]*)""")]
    public async Task GivenGrape(string name)
    {
        var grape = new GrapeVariety { OwnerId = "anna" };
        grape.Rename(name);
        world.Db.GrapeVarieties.Add(grape);
        await world.Db.SaveChangesAsync();
    }

    // ----- When -----

    [When(@"^der Grundbestand (?:erneut )?eingespielt wird$")]
    public async Task WhenImport()
    {
        _importError = null;
        try { await Seeder().RunAsync(); }
        catch (Exception ex) { _importError = ex; }
    }

    [When(@"der Grundbestand korrigiert und erneut eingespielt wird")]
    public async Task WhenFixedAndImported()
    {
        _data = Fixture();
        _importError = null;
        await Seeder().RunAsync();
    }

    // ----- Then -----

    [Then(@"hat der Katalogwein ""([^""]*)"" die Herkunft ""([^""]*)""")]
    public async Task ThenOrigin(string name, string path)
    {
        Assert.Null(_importError);
        var wine = await WineAsync(name);
        var parts = new List<string> { wine.Country!.Name };
        var chain = new List<string>();
        for (var region = wine.Region; region is not null;
             region = region.ParentRegionId is { } pid ? await world.Db.Regions.SingleAsync(r => r.Id == pid) : null)
            chain.Insert(0, region.Name);
        parts.AddRange(chain);
        Assert.Equal(path, string.Join(" > ", parts));
    }

    [Then(@"der Katalogwein ""([^""]*)"" hat das Land ""([^""]*)""")]
    public async Task ThenCountry(string name, string country) => Assert.Equal(country, (await WineAsync(name)).Country?.Name);

    [Then(@"der Katalogwein ""([^""]*)"" hat die Region ""([^""]*)""")]
    public async Task ThenRegion(string name, string region) => Assert.Equal(region, (await WineAsync(name)).Region?.Name);

    [Then(@"der Katalogwein ""([^""]*)"" hat die Rebsorten ""([^""]*)""")]
    public async Task ThenGrapes(string name, string list) =>
        Assert.Equal(list, string.Join(", ", (await WineAsync(name)).Grapes.OrderBy(g => g.Position).Select(g => g.GrapeVariety.Name)));

    [Then(@"der Katalogwein ""([^""]*)"" hat das Trinkfenster (\d+) bis (\d+)")]
    public async Task ThenWindow(string name, int from, int until)
    {
        var wine = await WineAsync(name);
        Assert.Equal((from, until), (wine.DrinkFrom, wine.DrinkUntil));
    }

    [Then(@"die Version (\d+) des Grundbestands ist vermerkt")]
    public async Task ThenVersion(int version) =>
        Assert.Equal(version, (await world.Db.SeedHistory.AsNoTracking().SingleAsync(h => h.Name == SeedPackage.Name)).Version);

    [Then(@"keine Version des Grundbestands ist vermerkt")]
    public async Task ThenNoVersion() => Assert.False(await world.Db.SeedHistory.AnyAsync());

    [Then(@"die Rebsorte ""([^""]*)"" ist vorhanden")]
    public async Task ThenGrapeExists(string name) =>
        Assert.True(await world.Db.GrapeVarieties.AnyAsync(g => g.NormalizedName == OriginName.Normalize(name)));

    [Then(@"gibt es genau eine Rebsorte ""([^""]*)""")]
    public async Task ThenOneGrape(string name) =>
        Assert.Equal(1, await world.Db.GrapeVarieties.CountAsync(g => g.NormalizedName == OriginName.Normalize(name)));

    [Then(@"kein Benutzer hat Flaschen im Keller")]
    public async Task ThenNoBottles() => Assert.Equal(0, await world.Db.Wines.CountAsync());

    [Then(@"ist der Datenbestand unverändert")]
    public async Task ThenUnchanged()
    {
        Assert.Equal(_snapshot, await CountsAsync());
        Assert.Equal(_appliedAt, (await world.Db.SeedHistory.AsNoTracking().SingleAsync()).AppliedAt);
    }

    [Then(@"hat der Katalogwein ""([^""]*)"" ein Etikett mit der Wertung (\d+)")]
    public async Task ThenLabel(string name, int score)
    {
        var wine = await WineAsync(name);
        Assert.NotNull(wine.LabelImageId);
        Assert.Equal(score, wine.LabelScore);
        var image = await world.Db.StoredImages.AsNoTracking().SingleAsync(i => i.Id == wine.LabelImageId);
        Assert.Equal("system", image.OwnerId);
        Assert.NotEmpty(image.Data);
    }

    [Then(@"hat der Katalogwein ""([^""]*)"" kein Etikett")]
    public async Task ThenNoLabel(string name) => Assert.Null((await WineAsync(name)).LabelImageId);

    [Then(@"der Katalogwein ""([^""]*)"" ist angelegt")]
    public async Task ThenCreated(string name) => Assert.True(await world.Db.CatalogWines.AnyAsync(w => w.Name == name));

    [Then(@"ersetzt ein Etikett mit der Wertung (\d+) das Etikett von ""([^""]*)""")]
    public async Task ThenReplaces(int score, string name)
    {
        var wine = await WineAsync(name);
        Assert.True(LabelQuality.Replaces(score, wine.LabelImageId is not null, wine.LabelScore));
    }

    [Then(@"ein Etikett mit der Wertung (\d+) ersetzt das Etikett von ""([^""]*)"" nicht")]
    public async Task ThenReplacesNot(int score, string name)
    {
        var wine = await WineAsync(name);
        Assert.False(LabelQuality.Replaces(score, wine.LabelImageId is not null, wine.LabelScore));
    }

    [Then(@"gibt es den Katalogwein ""([^""]*)"" genau einmal")]
    public async Task ThenExactlyOnce(string name) => Assert.Equal(1, await world.Db.CatalogWines.CountAsync(w => w.Name == name));

    [Then(@"der Katalogwein ""([^""]*)"" hat weiterhin das eigene Etikett")]
    public async Task ThenOwnLabel(string name)
    {
        var wine = await WineAsync(name);
        Assert.Equal(77, wine.LabelScore);
        var image = await world.Db.StoredImages.AsNoTracking().SingleAsync(i => i.Id == wine.LabelImageId);
        Assert.Equal("anna", image.OwnerId);
    }

    [Then(@"gibt es genau ein Land mit Italien-Bezug")]
    public async Task ThenOneItaly()
    {
        var names = new[] { "ITALIEN", "ITALY", "ITALIA" };
        Assert.Equal(1, await world.Db.Countries.CountAsync(c => names.Contains(c.NormalizedName)));
    }

    [Then(@"gibt es genau eine Region ""([^""]*)"" in Italien")]
    public async Task ThenOneRegion(string name)
    {
        // Only one "Toskana"/"Toscana" region exists: the renamed one was reused, not duplicated.
        var tuscan = new[] { "TOSKANA", "TOSCANA", "TUSCANY" };
        var regions = await world.Db.Regions.Where(r => tuscan.Contains(r.NormalizedName)).ToListAsync();
        Assert.Equal(name, Assert.Single(regions).Name);
    }

    [Then(@"ist der Import fehlgeschlagen")]
    public void ThenFailed() => Assert.NotNull(_importError);

    [Then(@"es gibt keine Katalogweine, Länder, Regionen und Rebsorten")]
    public async Task ThenNothing() => Assert.All(await CountsAsync(), c => Assert.Equal(0, c));

    private async Task<int[]> CountsAsync() =>
    [
        await world.Db.Countries.CountAsync(), await world.Db.Regions.CountAsync(), await world.Db.OriginAliases.CountAsync(),
        await world.Db.GrapeVarieties.CountAsync(), await world.Db.CatalogWines.CountAsync(),
        await world.Db.WineGrapes.CountAsync(), await world.Db.StoredImages.CountAsync()
    ];
}
