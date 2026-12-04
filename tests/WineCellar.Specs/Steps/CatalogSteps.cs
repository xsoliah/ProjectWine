using Microsoft.EntityFrameworkCore;
using Reqnroll;
using WineCellar.Application;
using WineCellar.Application.Services;
using WineCellar.Domain;
using WineCellar.Specs.Support;

namespace WineCellar.Specs.Steps;

/// <summary>Steps for the shared wine catalog and the one-off merge of the formerly private data.</summary>
[Binding]
public class CatalogSteps(TestWorld world)
{
    private IReadOnlyList<CatalogWineDto> _hits = [];

    // ----- adding wines -----

    [Given(@"ich lege den Wein ""([^""]*)"" von ""([^""]*)"" aus (\d+) mit (\d+) Flaschen? an")]
    [When(@"ich den Wein ""([^""]*)"" von ""([^""]*)"" aus (\d+) mit (\d+) Flaschen? anlege")]
    public async Task Create(string name, string producer, int vintage, int quantity) =>
        await world.TryAsync(async () => Remember(await world.Wines.CreateAsync(
            new SaveWineRequest(null, name, producer, vintage, Quantity: quantity))));

    [When(@"ich den Wein ""([^""]*)"" von ""([^""]*)"" aus (\d+) als Magnum anlege")]
    public async Task CreateMagnum(string name, string producer, int vintage) =>
        await world.TryAsync(async () => Remember(await world.Wines.CreateAsync(
            new SaveWineRequest(null, name, producer, vintage, BottleSizeMl: 1500, Quantity: 1))));

    [When(@"ich den Wein ""([^""]*)"" von ""([^""]*)"" aus (\d+) mit dem Trinkfenster (\d+) bis (\d+) anlege")]
    public async Task CreateWithWindow(string name, string producer, int vintage, int from, int until) =>
        await world.TryAsync(async () => Remember(await world.Wines.CreateAsync(
            new SaveWineRequest(null, name, producer, vintage, Quantity: 1, DrinkFrom: from, DrinkUntil: until))));

    [Given(@"ich lege den Wein ""([^""]*)"" von ""([^""]*)"" aus (\d+) mit (\d+) Flaschen?, Preis (\d+) und Notiz ""([^""]*)"" an")]
    public async Task CreatePersonal(string name, string producer, int vintage, int quantity, decimal price, string note) =>
        Remember(await world.Wines.CreateAsync(new SaveWineRequest(null, name, producer, vintage, Quantity: quantity,
            PurchasePrice: price, Notes: note)));

    [Given(@"ich lege den Wein ""([^""]*)"" mit dem Barcode ""([^""]*)"" an")]
    public async Task CreateWithBarcode(string name, string barcode) =>
        Remember(await world.Wines.CreateAsync(new SaveWineRequest(barcode, name, Quantity: 1)));

    // ----- catalog -----

    [When(@"ich im Katalog ""([^""]*)"" suche")]
    public async Task Search(string text) => _hits = await world.Catalog.SearchAsync(text, null);

    [When(@"ich im Katalog den Barcode ""([^""]*)"" suche")]
    public async Task SearchBarcode(string code) => _hits = await world.Catalog.SearchAsync(null, code);

    [Given(@"ich übernehme den Katalogwein ""([^""]*)"" in meinen Keller")]
    public async Task TakeOverOne(string name) => await TakeOver(name, 1);

    [When(@"ich den Katalogwein ""([^""]*)"" mit (\d+) Flaschen? in meinen Keller übernehme")]
    public async Task TakeOver(string name, int quantity)
    {
        var id = (await world.Db.CatalogWines.SingleAsync(c => c.Name == name)).Id;
        await world.TryAsync(async () => Remember(await world.Catalog.AddToCellarAsync(id, new AddToCellarRequest(quantity))));
    }

    [Then(@"findet die Katalogsuche ""([^""]*)""")]
    public void ThenFound(string name) => Assert.Contains(_hits, h => h.Name == name);

    [Then(@"zeigt der Katalogtreffer ""([^""]*)"" keinen eigenen Bestand")]
    public void ThenNoOwnStock(string name)
    {
        var hit = Assert.Single(_hits, h => h.Name == name);
        Assert.Null(hit.OwnWineId);
        Assert.Equal(0, hit.OwnQuantity);
    }

    [Then(@"ist der erste Katalogtreffer der Jahrgang (\d+)")]
    public void ThenFirstVintage(int vintage) => Assert.Equal(vintage, _hits[0].Vintage);

    [Then(@"liefert die Suche den Katalogwein ""([^""]*)""")]
    public void ThenLookupCatalog(string name)
    {
        Assert.Equal(LookupSource.Catalog, world.LastLookup?.Source);
        Assert.Equal(name, world.LastLookup!.CatalogWine?.Name);
    }

    [Then(@"gibt es im Katalog (\d+) Weine?")]
    public async Task ThenCatalogCount(int count) => Assert.Equal(count, await world.Db.CatalogWines.CountAsync());

    [Then(@"habe ich (\d+) Kellereintr(?:ag|äge)")]
    public async Task ThenEntries(int count) =>
        Assert.Equal(count, (await world.Wines.ListAsync(new WineQuery(InCellarOnly: false))).Count);

    [Then(@"hat mein Wein ""([^""]*)"" keinen Preis und keine Notiz")]
    public async Task ThenNoPersonal(string name)
    {
        var wine = await world.FindWineAsync(name);
        Assert.Null(wine.PurchasePrice);
        Assert.Null(wine.Notes);
    }

    [Then(@"zeigt mein Wein ""([^""]*)"" das Etikett des Katalogweins")]
    public async Task ThenCatalogLabel(string name)
    {
        var catalog = await world.Db.CatalogWines.AsNoTracking().SingleAsync(c => c.Name == name);
        Assert.NotNull(catalog.LabelImageId);
        Assert.Equal(catalog.LabelImageId, (await world.FindWineAsync(name)).LabelImageId);
    }

    // ----- editing master data -----

    [When(@"ich beim Wein ""([^""]*)"" das Trinkfenster auf (\d+) bis (\d+) setze")]
    public async Task SetWindow(string name, int from, int until) =>
        await world.TryAsync(async () =>
        {
            var wine = await world.FindWineAsync(name);
            await world.Wines.UpdateAsync(wine.Id, GrapeSteps.ToSaveRequest(wine) with { DrinkFrom = from, DrinkUntil = until });
        });

    [Then(@"hat mein Wein ""([^""]*)"" das Trinkfenster (\d+) bis (\d+)")]
    public async Task ThenWindow(string name, int from, int until)
    {
        var wine = await world.FindWineAsync(name);
        Assert.Equal((from, until), (wine.DrinkFrom, wine.DrinkUntil));
    }

    [When(@"ich einem vorhandenen Wein ""([^""]*)"" die Rebsorte ""([^""]*)"" gebe")]
    public async Task SetGrape(string name, string grape) =>
        await world.TryAsync(async () =>
        {
            var id = (await world.Grapes.ListAsync()).FirstOrDefault(g => g.Name == grape)?.Id
                     ?? (await world.Grapes.CreateAsync(new SaveOriginRequest(grape))).Id;
            var wine = await world.FindWineAsync(name);
            await world.Wines.UpdateAsync(wine.Id, GrapeSteps.ToSaveRequest(wine) with { Grapes = [new WineGrapeRequest(id, null)] });
        });

    [When(@"ich beim Wein ""([^""]*)"" aus (\d+) den Jahrgang auf (\d+) ändere")]
    public async Task ChangeVintage(string name, int from, int to) =>
        await world.TryAsync(async () =>
        {
            var wine = (await world.Wines.ListAsync(new WineQuery(InCellarOnly: false))).Single(w => w.Name == name && w.Vintage == from);
            await world.Wines.UpdateAsync(wine.Id, GrapeSteps.ToSaveRequest(wine) with { Vintage = to });
        });

    // ----- merge of the formerly private data -----

    [Given(@"^vor der Umstellung hat ""([^""]*)"" den Wein ""([^""]*)"" aus (\d+) mit (\d+) Flaschen?$")]
    public Task GivenLegacyWineSimple(string owner, string name, int vintage, int quantity) =>
        GivenLegacyWine(owner, name, vintage, quantity, null, null, null);

    [Given(@"^vor der Umstellung hat ""([^""]*)"" den Wein ""([^""]*)"" aus (\d+) mit (\d+) Flaschen? und dem Trinkfenster (\d+) bis (\d+), geändert vor (\d+) Tagen$")]
    public async Task GivenLegacyWine(string owner, string name, int vintage, int quantity, string? from, string? until, string? daysAgo)
    {
        await world.LoginAsync(owner);
        var catalog = new CatalogWine
        {
            DrinkFrom = string.IsNullOrEmpty(from) ? null : int.Parse(from),
            DrinkUntil = string.IsNullOrEmpty(until) ? null : int.Parse(until),
            UpdatedAt = DateTime.UtcNow.AddDays(-(string.IsNullOrEmpty(daysAgo) ? 0 : int.Parse(daysAgo))),
        };
        catalog.SetIdentity(null, name, vintage, 750);
        catalog.MarkForMerge();
        var wine = new Wine { OwnerId = owner, CatalogWineId = catalog.Id, Catalog = catalog };
        wine.SetQuantity(quantity);
        world.Db.CatalogWines.Add(catalog);
        world.Db.Wines.Add(wine);
        await world.Db.SaveChangesAsync();
    }

    [Given(@"vor der Umstellung liegt Annas ""([^""]*)"" im Regal ""([^""]*)""")]
    public async Task GivenLegacySlot(string name, string rackName)
    {
        await world.LoginAsync("anna");
        var rack = await world.Racks.CreateAsync(new SaveRackRequest(rackName, 2, 2));
        var wine = await world.Db.Wines.SingleAsync(w => w.OwnerId == "anna" && w.Catalog.Name == name);
        await world.Racks.PlaceAsync(rack.Id, new PlaceBottleRequest(wine.Id, 1, 1));
    }

    [Given(@"vor der Umstellung hat ""([^""]*)"" das Land ""([^""]*)"" mit der Region ""([^""]*)""")]
    public async Task GivenLegacyOrigin(string owner, string countryName, string regionName)
    {
        await world.LoginAsync(owner);
        var country = new Country { OwnerId = owner };
        country.Rename(countryName);
        var region = new Region { OwnerId = owner, CountryId = country.Id, Country = country };
        region.Rename(regionName);
        world.Db.Countries.Add(country);
        world.Db.Regions.Add(region);
        await world.Db.SaveChangesAsync();
    }

    [Given(@"vor der Umstellung hat ""([^""]*)"" die Rebsorte ""([^""]*)"" in einer Verkostung ""([^""]*)""")]
    public async Task GivenLegacyGrape(string owner, string grapeName, string tastingName)
    {
        await world.LoginAsync(owner);
        var grape = new GrapeVariety { OwnerId = owner };
        grape.Rename(grapeName);
        var tasting = new Tasting { OwnerId = owner };
        tasting.Update(null, tastingName, null, null, null, null, null, DateTime.UtcNow, DateTime.UtcNow);
        tasting.Grapes.Add(new TastingGrape { TastingId = tasting.Id, GrapeVarietyId = grape.Id, Position = 0 });
        world.Db.GrapeVarieties.Add(grape);
        world.Db.Tastings.Add(tasting);
        await world.Db.SaveChangesAsync();
    }

    [Given(@"vor der Umstellung hat ""([^""]*)"" eine Verkostung ""([^""]*)"" aus (\d+)")]
    public async Task GivenLegacyTasting(string owner, string name, int vintage)
    {
        await world.LoginAsync(owner);
        var tasting = new Tasting { OwnerId = owner };
        tasting.Update(null, name, vintage, null, null, null, null, DateTime.UtcNow, DateTime.UtcNow);
        world.Db.Tastings.Add(tasting);
        await world.Db.SaveChangesAsync();
    }

    [When(@"die Umstellung läuft")]
    public async Task WhenMerge()
    {
        await new CatalogMerger(world.Db, world.LabelRater).RunAsync();
        world.Db.ChangeTracker.Clear();
    }

    [Then(@"hat ""([^""]*)"" (\d+) Flaschen? ""([^""]*)""")]
    public async Task ThenOwnerHas(string owner, int quantity, string name)
    {
        await world.LoginAsync(owner);
        var wine = Assert.Single(await world.Wines.ListAsync(new WineQuery(InCellarOnly: false)), w => string.Equals(w.Name, name, StringComparison.OrdinalIgnoreCase));
        Assert.Equal(quantity, wine.Quantity);
    }

    [Then(@"liegt Annas ""([^""]*)"" weiterhin im Regal ""([^""]*)""")]
    public async Task ThenSlotKept(string name, string rack)
    {
        await world.LoginAsync("anna");
        var wine = await world.FindWineAsync(name);
        Assert.Contains(wine.Slots, s => s.RackName == rack);
    }

    [Then(@"gibt es genau ein Land ""([^""]*)"" mit genau einer Region ""([^""]*)""")]
    public async Task ThenOneCountry(string country, string region)
    {
        var c = Assert.Single(await world.Db.Countries.Include(x => x.Regions).ToListAsync(), x => x.Name == country);
        Assert.Single(c.Regions, r => r.Name == region);
    }

    [Then(@"gibt es genau eine Rebsorte ""([^""]*)"", auf die beide Verkostungen verweisen")]
    public async Task ThenOneGrape(string grape)
    {
        var g = Assert.Single(await world.Db.GrapeVarieties.ToListAsync(), x => x.Name == grape);
        Assert.Equal(2, await world.Db.TastingGrapes.CountAsync(t => t.GrapeVarietyId == g.Id));
    }

    [Then(@"verweist die Verkostung ""([^""]*)"" auf den Katalogwein ""([^""]*)"" aus (\d+)")]
    public async Task ThenTastingLinked(string tasting, string name, int vintage)
    {
        var t = await world.Db.Tastings.SingleAsync(x => x.Name == tasting);
        var c = await world.Db.CatalogWines.SingleAsync(x => x.Name == name && x.Vintage == vintage);
        Assert.Equal(c.Id, t.CatalogWineId);
    }

    [Then(@"ist die Verkostung ""([^""]*)"" mit keinem Katalogwein verknüpft")]
    public async Task ThenTastingUnlinked(string tasting) =>
        Assert.Null((await world.Db.Tastings.SingleAsync(x => x.Name == tasting)).CatalogWineId);

    private void Remember(WineDto wine) => world.KnownWines[wine.Name] = wine.Id;
}

[Binding]
public class CatalogLabelSteps(TestWorld world)
{
    private readonly Dictionary<string, Guid> _labelOf = new();

    [Given(@"(Annas|Bens) ""([^""]*)"" hat ein Etikett mit der Note (\d+)")]
    public async Task GivenLabel(string who, string name, int score)
    {
        var owner = who == "Annas" ? "anna" : "ben";
        var bytes = System.Text.Encoding.UTF8.GetBytes($"label-{owner}-{name}");
        world.LabelRater.Set(bytes, score);
        var image = new StoredImage { OwnerId = owner, ContentType = "image/png", Data = bytes };
        world.Db.StoredImages.Add(image);
        var wine = await world.Db.Wines.SingleAsync(w => w.OwnerId == owner && w.Catalog.Name == name);
        wine.Catalog.LabelImageId = image.Id;
        await world.Db.SaveChangesAsync();
        _labelOf[who] = image.Id;
    }

    [Then(@"zeigt der Katalogwein ""([^""]*)"" (Annas|Bens) Etikett")]
    public async Task ThenShows(string name, string who) =>
        Assert.Equal(_labelOf[who], (await world.Db.CatalogWines.SingleAsync(c => c.Name == name)).LabelImageId);

    [Then(@"^(Annas|Bens) Etikett ist gelöscht$")]
    public async Task ThenDeleted(string who) =>
        Assert.False(await world.Db.StoredImages.AnyAsync(i => i.Id == _labelOf[who]));
}
