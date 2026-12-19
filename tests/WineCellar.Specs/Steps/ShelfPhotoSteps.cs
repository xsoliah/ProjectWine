using Reqnroll;
using WineCellar.Application;
using WineCellar.Domain;
using WineCellar.Specs.Support;

namespace WineCellar.Specs.Steps;

[Binding]
public class ShelfPhotoSteps(TestWorld world)
{
    private readonly Dictionary<string, Guid> _clientIds = new();
    private ShelfPhotoDto? _last;
    private StartShelfResearchResultDto? _started;
    private WineDto? _accepted;

    private async Task Upload(string rack, int row, IReadOnlyList<int> columns, int bottles, string? clientKey = null, bool withPhoto = true)
    {
        var clientId = clientKey is null ? Guid.NewGuid()
            : _clientIds.TryGetValue(clientKey, out var known) ? known : _clientIds[clientKey] = Guid.NewGuid();
        _last = await world.ShelfPhotos.UploadAsync(clientId, world.KnownRacks[rack],
            columns.Select(c => new ShelfSlotDto(row, c)).ToList(), bottles,
            withPhoto ? TestImages.LabelPhoto().Photo : null, null, null, DateTime.UtcNow);
    }

    // ----- Given / When: upload -----

    [Given(@"ich habe ein Regalfoto für ""([^""]*)"" Reihe (\d+), Spalte (\d+) hochgeladen")]
    public async Task GivenUploaded(string rack, int row, int column) => await Upload(rack, row, [column], 1);

    [Given(@"ich habe ein Regalfoto mit (\d+) Flaschen für ""([^""]*)"" Reihe (\d+), Spalten (\d+) und (\d+) hochgeladen")]
    public async Task GivenUploadedTwo(int bottles, string rack, int row, int c1, int c2) => await Upload(rack, row, [c1, c2], bottles);

    [Given(@"ich habe (\d+) Regalfotos in ""([^""]*)"" hochgeladen")]
    public async Task GivenUploadedMany(int count, string rack)
    {
        for (var i = 0; i < count; i++) await Upload(rack, 1 + i / 4, [1 + i % 4], 1);
    }

    [When(@"ich ein Regalfoto für ""([^""]*)"" Reihe (\d+), Spalte (\d+) hochlade")]
    public async Task WhenUpload(string rack, int row, int column) =>
        await world.TryAsync(() => Upload(rack, row, [column], 1));

    [When(@"ich ein Regalfoto mit der Kennung ""([^""]*)"" für ""([^""]*)"" Reihe (\d+), Spalte (\d+) hochlade")]
    public async Task WhenUploadWithId(string key, string rack, int row, int column) =>
        await world.TryAsync(() => Upload(rack, row, [column], 1, key));

    [When(@"ich ein Regalfoto ohne Foto für ""([^""]*)"" Reihe (\d+), Spalte (\d+) hochlade")]
    public async Task WhenUploadWithoutPhoto(string rack, int row, int column) =>
        await world.TryAsync(() => Upload(rack, row, [column], 1, withPhoto: false));

    // ----- Given / When: later -----

    [Given(@"ich habe für alle Regalfotos die Recherche gestartet")]
    [When(@"ich für alle Regalfotos die Recherche starte")]
    public async Task WhenStartAll()
    {
        var ids = (await world.ShelfPhotos.ListAsync()).Select(p => p.Id).ToList();
        _started = await world.ShelfPhotos.StartResearchAsync(ids);
        if (_started.Started.Count > 0)
            world.LastDraft = (await world.Captures.ListAsync()).First(d => d.Id == _started.Started[0].DraftId);
    }

    [When(@"ich den Entwurf des Regalfotos als neuen Wein ""([^""]*)"" übernehme")]
    public async Task WhenAcceptAsNew(string name)
    {
        var photo = (await world.ShelfPhotos.ListAsync()).Single();
        var wine = await world.Wines.CreateAsync(new SaveWineRequest(Barcode: null, Name: name, Quantity: photo.BottleCount));
        _accepted = await world.Captures.AcceptAsync(photo.DraftId!.Value, new AcceptCaptureRequest(WineId: wine.Id));
    }

    [When(@"ich den Entwurf des Regalfotos verwerfe")]
    public async Task WhenDiscardDraft() =>
        await world.Captures.DiscardAsync((await world.ShelfPhotos.ListAsync()).Single().DraftId!.Value);

    [When(@"ich das Regalfoto dem Wein ""([^""]*)"" zuordne")]
    public async Task WhenAssign(string wine)
    {
        var catalogId = (await world.FindWineAsync(wine)).CatalogWineId!.Value;
        await world.ShelfPhotos.AssignAsync((await world.ShelfPhotos.ListAsync()).Single().Id, new AssignShelfPhotoRequest(catalogId));
    }

    [Given(@"ich habe das Regalfoto verworfen")]
    [When(@"ich das Regalfoto verwerfe")]
    public async Task WhenDiscard() => await world.ShelfPhotos.DiscardAsync((await world.ShelfPhotos.ListAsync()).Single().Id);

    // ----- Then -----

    [Then(@"habe ich (\d+) Regalfotos?")]
    [Then(@"ich habe (\d+) Regalfotos?")]
    public async Task ThenCount(int count) => Assert.Equal(count, (await world.ShelfPhotos.ListAsync()).Count);

    [Then(@"wurde für (\d+) Regalfotos? die Recherche gestartet")]
    public void ThenStarted(int count) => Assert.Equal(count, _started!.Started.Count);

    [Then(@"(\d+) Regalfotos? bleiben offen mit dem Hinweis ""([^""]*)""")]
    public async Task ThenLeftOpen(int count, string hint)
    {
        Assert.Equal(count, _started!.NotStarted);
        Assert.Contains(hint, _started.Message);
        Assert.Equal(count, (await world.ShelfPhotos.ListAsync()).Count(p => p.State == ShelfPhotoState.Open));
    }

    [Then(@"das Regalfoto ist offen")]
    public async Task ThenOpen()
    {
        var photo = (await world.ShelfPhotos.ListAsync()).Single();
        Assert.Equal(ShelfPhotoState.Open, photo.State);
        Assert.NotNull(await world.Images.GetAsync(photo.FrontImageId));
    }

    [Then(@"meldet die Übernahme (\d+) nicht eingelagerte Flaschen?")]
    public void ThenNotPlaced(int count) => Assert.Equal(count, _accepted!.ShelfNotPlaced);
}
