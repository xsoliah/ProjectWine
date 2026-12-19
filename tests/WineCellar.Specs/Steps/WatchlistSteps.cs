using Microsoft.EntityFrameworkCore;
using Reqnroll;
using WineCellar.Application;
using WineCellar.Domain;
using WineCellar.Specs.Support;

namespace WineCellar.Specs.Steps;

[Binding]
public class WatchlistSteps(TestWorld world)
{
    // ----- Given / When -----

    [Given(@"""([^""]*)"" hat den Wein ""([^""]*)"" von ""([^""]*)"" aus (\d+) im Keller")]
    public async Task GivenOtherHasWine(string owner, string name, string producer, int vintage)
    {
        var me = world.User.UserId;
        await world.LoginAsync(owner);
        await world.Wines.CreateAsync(new SaveWineRequest(Barcode: null, Name: name, Producer: producer, Vintage: vintage));
        await world.LoginAsync(me);
    }

    [Given(@"ich habe den Katalogwein ""([^""]*)"" gemerkt")]
    [When(@"ich den Katalogwein ""([^""]*)"" merke")]
    public async Task WhenWatchCatalog(string name)
    {
        var id = await world.Db.CatalogWines.Where(c => c.Name == name).Select(c => c.Id).SingleAsync();
        await world.TryAsync(async () => await world.Watchlist.AddAsync(new AddToWatchlistRequest(CatalogWineId: id)));
    }

    [Given(@"ich habe den neuen Wein ""([^""]*)"" von ""([^""]*)"" aus (\d+) gemerkt")]
    [When(@"ich den neuen Wein ""([^""]*)"" von ""([^""]*)"" aus (\d+) merke")]
    public async Task WhenWatchNew(string name, string producer, int vintage) =>
        await world.TryAsync(async () => await world.Watchlist.AddAsync(new AddToWatchlistRequest(
            Wine: new SaveWineRequest(Barcode: null, Name: name, Producer: producer, Vintage: vintage, Quantity: 0))));

    [When(@"ich beim gemerkten Wein ""([^""]*)"" die Notiz ""([^""]*)"" speichere")]
    public async Task WhenNote(string name, string note) =>
        await world.Watchlist.UpdateNoteAsync((await FindAsync(name)).Id, new UpdateWatchlistNoteRequest(note));

    [When(@"ich den gemerkten Wein ""([^""]*)"" entferne")]
    public async Task WhenRemove(string name) => await world.Watchlist.RemoveAsync((await FindAsync(name)).Id);

    [When(@"ich Annas gemerkten Wein ""([^""]*)"" entferne")]
    public async Task WhenRemoveForeign(string name)
    {
        var id = await world.Db.WatchlistEntries.Where(e => e.OwnerId == "anna" && e.Catalog.Name == name).Select(e => e.Id).SingleAsync();
        await world.TryAsync(async () => await world.Watchlist.RemoveAsync(id));
    }

    [Given(@"""([^""]*)"" hat jeden Katalogwein ""([^""]*)"" gemerkt")]
    public async Task GivenWatchAll(string owner, string name)
    {
        foreach (var id in await world.Db.CatalogWines.Where(c => c.Name == name).Select(c => c.Id).ToListAsync())
            world.Db.WatchlistEntries.Add(new WatchlistEntry { OwnerId = owner, CatalogWineId = id });
        await world.Db.SaveChangesAsync();
    }

    [Given(@"ich habe ein Foto des Etiketts für die Merkliste aufgenommen")]
    [When(@"ich ein Foto des Etiketts für die Merkliste aufnehme")]
    public async Task CaptureForWatchlist()
    {
        var (photo, _) = TestImages.LabelPhoto();
        world.LastDraft = await world.Captures.CreateAsync(photo, null, 1, null, target: CaptureTarget.Watchlist);
    }

    [When(@"ich den Entwurf auf die Merkliste übernehme")]
    public async Task WhenAcceptToWatchlist()
    {
        var d = await world.Captures.GetAsync(world.LastDraft!.Id);
        await world.Watchlist.AddAsync(new AddToWatchlistRequest(
            Wine: new SaveWineRequest(Barcode: null, Name: d.Name!.Value, Producer: d.Producer?.Value, Vintage: d.Vintage?.Value, Quantity: 0),
            FromCaptureId: d.Summary.Id));
    }

    [When(@"ich den Entwurf in den Keller übernehmen will")]
    public async Task WhenAcceptToCellar()
    {
        var d = await world.Captures.GetAsync(world.LastDraft!.Id);
        await world.TryAsync(async () =>
        {
            var wine = await world.Wines.CreateAsync(new SaveWineRequest(Barcode: null, Name: d.Name!.Value));
            await world.Captures.AcceptAsync(d.Summary.Id, new AcceptCaptureRequest(WineId: wine.Id));
        });
    }

    // ----- Then -----

    [Then(@"steht ""([^""]*)"" auf meiner Merkliste")]
    public async Task ThenOnList(string name) =>
        Assert.Contains(await world.Watchlist.ListAsync(), e => e.Wine.Name == name);

    [Then(@"enthält meine Merkliste (\d+) Eintr(?:ag|äge)")]
    public async Task ThenCount(int count) => Assert.Equal(count, (await world.Watchlist.ListAsync()).Count);

    [Then(@"hat der gemerkte Wein ""([^""]*)"" die Notiz ""([^""]*)""")]
    public async Task ThenNote(string name, string note) => Assert.Equal(note, (await FindAsync(name)).Note);

    [Then(@"zeigt meine Merkliste zuerst ""([^""]*)""")]
    public async Task ThenFirst(string name) => Assert.Equal(name, (await world.Watchlist.ListAsync())[0].Wine.Name);

    [Then(@"gibt es keine Einträge auf Merklisten mehr")]
    public async Task ThenNoEntries() => Assert.False(await world.Db.WatchlistEntries.AnyAsync());

    [Then(@"hat ""([^""]*)"" genau einen gemerkten Wein ""([^""]*)""")]
    public async Task ThenExactlyOne(string owner, string name)
    {
        await world.LoginAsync(owner);
        Assert.Single(await world.Watchlist.ListAsync(), e => e.Wine.Name == name);
    }

    [Then(@"ist der Entwurf für das Ziel ""Merkliste"" bestimmt")]
    public void ThenTarget() => Assert.Equal(CaptureTarget.Watchlist, world.LastDraft!.Target);

    private async Task<WatchlistEntryDto> FindAsync(string name) =>
        (await world.Watchlist.ListAsync()).Single(e => e.Wine.Name == name);
}
