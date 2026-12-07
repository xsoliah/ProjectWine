using System.Globalization;
using Microsoft.EntityFrameworkCore;
using Reqnroll;
using WineCellar.Application;
using WineCellar.Domain;
using WineCellar.Specs.Support;

namespace WineCellar.Specs.Steps;

[Binding]
public class TastingSteps(TestWorld world)
{
    // ----- Given / When -----

    [Given(@"ich habe im Keller ""([^""]*)"" von ""([^""]*)""")]
    public async Task GivenCellarWine(string name, string producer) =>
        await world.Wines.CreateAsync(new SaveWineRequest(Barcode: null, Name: name, Producer: producer));

    [Given(@"ich habe im Keller ""([^""]*)"" von ""([^""]*)"" mit Jahrgang (\d+)")]
    public async Task GivenCellarWineWithVintage(string name, string producer, int vintage) =>
        await world.Wines.CreateAsync(new SaveWineRequest(Barcode: null, Name: name, Producer: producer, Vintage: vintage));

    [Given(@"ich habe eine Verkostung:")]
    [When(@"ich eine Verkostung speichere:")]
    public async Task SaveTasting(Table table)
    {
        var request = await RequestAsync(table);
        await world.TryAsync(async () => await world.Tastings.CreateAsync(request));
    }

    [When(@"ich die Bewertung des Eintrags ""([^""]*)"" auf ""([^""]*)"" ändere")]
    public async Task WhenChangeRating(string name, string rating)
    {
        var current = await FindAsync(name);
        var request = new SaveTastingRequest(
            current.Producer, current.Name, current.Vintage, current.AlcoholPercent, current.Type,
            current.Grapes.Select(g => new WineGrapeRequest(g.Id, g.Percent)).ToList(), CommonSteps.ParseStars(rating), current.Note, current.TastedAt);
        await world.TryAsync(async () => await world.Tastings.UpdateAsync(current.Id, request));
    }

    [When(@"ich den Eintrag ""([^""]*)"" lösche")]
    public async Task WhenDelete(string name) =>
        await world.TryAsync(async () => await world.Tastings.DeleteAsync((await FindAsync(name)).Id));

    [When(@"ich den Eintrag ""([^""]*)"" von Anna ändere oder lösche")]
    public async Task WhenForeign(string name)
    {
        var id = await world.Db.Tastings.Where(t => t.Name == name).Select(t => t.Id).SingleAsync();
        await world.TryAsync(async () =>
        {
            await world.Tastings.UpdateAsync(id, new SaveTastingRequest(Name: "Geändert"));
            await world.Tastings.DeleteAsync(id);
        });
    }

    [When(@"ich nach ""([^""]*)"" suche")]
    public async Task WhenSearch(string text) => world.LastSuggestions = await world.Tastings.SuggestAsync(text);

    [When(@"ich mit KI nach ""([^""]*)"" suche")]
    public async Task WhenAiSearch(string text)
    {
        world.LastAiLookup = null;
        await world.TryAsync(async () => world.LastAiLookup = await world.Tastings.LookupAsync(text));
    }

    [Then(@"erkennt die KI Weingut ""([^""]*)"", Bezeichnung ""([^""]*)"" und Alkohol ([\d,]+)")]
    public void ThenAiFound(string producer, string name, string alcohol)
    {
        Assert.Null(world.LastError);
        Assert.NotNull(world.LastAiLookup);
        Assert.Equal(producer, world.LastAiLookup!.Producer);
        Assert.Equal(name, world.LastAiLookup.Name);
        Assert.Equal(CommonSteps.ParseMoney(alcohol), world.LastAiLookup.AlcoholPercent);
    }

    [Then(@"erkennt die KI die Rebsorte ""([^""]*)""")]
    public void ThenAiGrape(string grape) => Assert.Contains(grape, world.LastAiLookup!.Grapes.Select(g => g.Name));

    [Then(@"die KI wurde ohne Foto mit dem Text ""([^""]*)"" befragt")]
    public void ThenAiAsked(string text)
    {
        Assert.Equal(1, world.Agent.LookupCalls);
        Assert.Equal(0, world.Agent.LookupImages);
        Assert.Equal(text, world.Agent.LastHint);
    }

    [Then(@"die KI wurde nicht befragt")]
    public void ThenAiNotAsked() => Assert.Equal(0, world.Agent.Calls);

    [Given(@"der Agent erkennt keinen Wein")]
    public void GivenAgentFindsNothing() =>
        world.Agent.Result = world.Agent.Result with { IsWineLabel = false, Name = null, Producer = null };

    [Given(@"ich habe ein Foto des Etiketts für eine Verkostung aufgenommen")]
    [When(@"ich ein Foto des Etiketts für eine Verkostung aufnehme")]
    public async Task CaptureForTasting()
    {
        var (photo, _) = TestImages.LabelPhoto();
        world.LastDraft = await world.Captures.CreateAsync(photo, null, 1, null, target: CaptureTarget.Tasting);
    }

    [When(@"ich den Entwurf als Verkostung mit der Bewertung ""([^""]*)"" speichere")]
    public async Task WhenAcceptAsTasting(string rating)
    {
        var d = await world.Captures.GetAsync(world.LastDraft!.Id);
        var request = new SaveTastingRequest(
            Producer: d.Producer?.Value,
            Name: d.Name?.Value,
            Vintage: d.Vintage?.Value,
            AlcoholPercent: d.AlcoholPercent is null ? null : (decimal)d.AlcoholPercent.Value,
            Type: d.Type?.Value,
            Rating: CommonSteps.ParseStars(rating),
            FromCaptureId: d.Summary.Id);
        await world.TryAsync(async () => await world.Tastings.CreateAsync(request));
    }

    [When(@"ich versuche, den Entwurf als Wein zu übernehmen")]
    public async Task WhenAcceptAsWine() =>
        await world.TryAsync(async () =>
            await world.Captures.AcceptAsync(world.LastDraft!.Id, new AcceptCaptureRequest(WineId: Guid.NewGuid())));

    // ----- Then -----

    [Then(@"enthält mein Verkostungsbuch (\d+) Eintr(?:ag|äge)")]
    public async Task ThenCount(int count) => Assert.Equal(count, (await world.Tastings.ListAsync()).Count);

    [Then(@"der Eintrag ""([^""]*)"" zeigt die Rebsortenanteile ""([^""]*)""")]
    public async Task ThenShares(string name, string expected) =>
        Assert.Equal(expected, string.Join(", ",
            (await FindAsync(name)).Grapes.Select(g => g.Percent is { } p ? $"{g.Name} {p} %" : g.Name)));

    [Then(@"schlägt der Vorschlag ""([^""]*)"" die Rebsortenanteile ""([^""]*)"" vor")]
    public void ThenSuggestionShares(string name, string expected) =>
        Assert.Equal(expected, string.Join(", ",
            world.LastSuggestions.First(s => s.Name == name).Grapes.Select(g => g.Percent is { } p ? $"{g.Name} {p} %" : g.Name)));

    [Then(@"erkennt die KI die Rebsortenanteile ""([^""]*)""")]
    public void ThenAiShares(string expected) =>
        Assert.Equal(expected, string.Join(", ",
            world.LastAiLookup!.Grapes.Select(g => g.Percent is { } p ? $"{g.Name} {p} %" : g.Name)));

    [Then(@"der Eintrag ""([^""]*)"" zeigt die Rebsorten ""([^""]*)"", Jahrgang (\d+), Alkohol ([\d,]+) und Bewertung ""([^""]*)""")]
    public async Task ThenShows(string name, string grapes, int vintage, string alcohol, string rating)
    {
        var t = await FindAsync(name);
        Assert.Equal(grapes, string.Join(", ", t.Grapes.Select(g => g.Name)));
        AssertDetails(t, vintage, alcohol, rating);
    }

    [Then(@"zeigt der Eintrag ""([^""]*)"" die Rebsorten ""([^""]*)""")]
    public async Task ThenShowsGrapes(string name, string grapes)
    {
        Assert.Null(world.LastError);
        Assert.Equal(grapes, string.Join(", ", (await FindAsync(name)).Grapes.Select(g => g.Name)));
    }

    [Then(@"der Eintrag ""([^""]*)"" hat Jahrgang (\d+), Alkohol ([\d,]+) und Bewertung ""([^""]*)""")]
    public async Task ThenHas(string name, int vintage, string alcohol, string rating) =>
        AssertDetails(await FindAsync(name), vintage, alcohol, rating);

    [Then(@"hat der Eintrag ""([^""]*)"" die Bewertung (\d+)")]
    public async Task ThenRating(string name, double rating) => Assert.Equal(rating, (await FindAsync(name)).Rating);

    [Then(@"der Eintrag ""([^""]*)"" stammt aus dem Keller und hat die Bewertung ""([^""]*)""")]
    public async Task ThenFromCellar(string name, string rating)
    {
        var t = await FindAsync(name);
        Assert.Equal(TastingEntrySource.Cellar, t.Source);
        Assert.Equal(t.Id, t.ArchiveEntryId);
        Assert.Equal(CommonSteps.ParseStars(rating), t.Rating);
    }

    [Then(@"der Eintrag ""([^""]*)"" stammt nicht aus dem Keller")]
    public async Task ThenNotFromCellar(string name) => Assert.Equal(TastingEntrySource.Tasting, (await FindAsync(name)).Source);

    [Then(@"mein Keller und mein Archiv sind unverändert leer")]
    public async Task ThenCellarUntouched()
    {
        Assert.Empty(await world.Wines.ListAsync(new WineQuery(InCellarOnly: false)));
        Assert.Empty(await world.Archive.ListAsync());
    }

    [Then(@"trägt der Eintrag ""([^""]*)"" den Zeitpunkt des Speicherns")]
    public async Task ThenNow(string name)
    {
        var tasted = (await FindAsync(name)).TastedAt;
        Assert.InRange((DateTime.UtcNow - tasted).TotalSeconds, -5, 60);
    }

    [Then(@"trägt der Eintrag ""([^""]*)"" den Zeitpunkt ""([^""]*)""")]
    public async Task ThenTime(string name, string text) =>
        Assert.Equal(ParseTime(text), (await FindAsync(name)).TastedAt);

    [Then(@"zeigt mein Verkostungsbuch die Reihenfolge ""([^""]*)""")]
    public async Task ThenOrder(string order) =>
        Assert.Equal(order, string.Join(", ", (await world.Tastings.ListAsync()).Select(t => t.Name)));

    [Then(@"wird ""([^""]*)"" vorgeschlagen")]
    public void ThenSuggested(string name) =>
        Assert.Contains(world.LastSuggestions, s => s.Name == name);

    [Then(@"wird ""([^""]*)"" aus dem Katalog vorgeschlagen")]
    public void ThenSuggestedFromCatalog(string name)
    {
        var s = Assert.Single(world.LastSuggestions, s => s.Name == name);
        Assert.Equal(TastingSuggestionSource.Catalog, s.Source);
        Assert.NotNull(s.CatalogWineId);
    }

    [When(@"ich den Vorschlag ""([^""]*)"" als Verkostung mit der Bewertung ""([^""]*)"" speichere")]
    public async Task WhenSaveSuggestion(string name, string rating)
    {
        var s = world.LastSuggestions.First(x => x.Name == name);
        await world.Tastings.CreateAsync(new SaveTastingRequest(s.Producer, s.Name, s.Vintage, s.AlcoholPercent, s.Type,
            Rating: CommonSteps.ParseStars(rating), CatalogWineId: s.CatalogWineId));
    }

    [Then(@"verweist der Eintrag ""([^""]*)"" auf den Katalogwein und zeigt dessen Etikett")]
    public async Task ThenLinked(string name)
    {
        var t = (await world.Tastings.ListAsync()).Single(x => x.Name == name);
        var catalog = await world.Db.CatalogWines.AsNoTracking().SingleAsync(c => c.Name == name);
        Assert.Equal(catalog.Id, t.CatalogWineId);
        Assert.NotNull(t.LabelImageId);
        Assert.Equal(catalog.LabelImageId, t.LabelImageId);
    }

    [Then(@"gibt es keinen Vorschlag")]
    public void ThenNoSuggestion() => Assert.Empty(world.LastSuggestions);

    [Then(@"enthalten die Vorschläge genau (\d+) Treffer")]
    public void ThenSuggestionCount(int count) => Assert.Equal(count, world.LastSuggestions.Count);

    [Then(@"der Vorschlag ""([^""]*)"" hat den Alkoholgehalt ([\d,]+)")]
    public void ThenSuggestionAlcohol(string name, string alcohol) =>
        Assert.Equal(CommonSteps.ParseMoney(alcohol), world.LastSuggestions.Single(s => s.Name == name).AlcoholPercent);

    [Then(@"schlägt der Vorschlag ""([^""]*)"" Weingut ""([^""]*)"", Jahrgang (\d+), Alkohol ([\d,]+) und die Rebsorte ""([^""]*)"" vor")]
    public void ThenSuggestionDetails(string name, string producer, int vintage, string alcohol, string grape)
    {
        var s = world.LastSuggestions.First(x => x.Name == name);
        Assert.Equal(producer, s.Producer);
        Assert.Equal(vintage, s.Vintage);
        Assert.Equal(CommonSteps.ParseMoney(alcohol), s.AlcoholPercent);
        Assert.Equal(grape, Assert.Single(s.Grapes).Name);
    }

    [Then(@"ist der Entwurf für das Ziel ""Verkostung"" bestimmt")]
    public void ThenTarget() => Assert.Equal(CaptureTarget.Tasting, world.LastDraft!.Target);

    [Then(@"hat der Entwurf den Alkoholgehalt ([\d,]+) vom Etikett")]
    public async Task ThenDraftAlcohol(string alcohol)
    {
        var field = (await world.Captures.GetAsync(world.LastDraft!.Id)).AlcoholPercent;
        Assert.NotNull(field);
        Assert.Equal((double)CommonSteps.ParseMoney(alcohol), field!.Value);
        Assert.Equal(WineCellar.Application.Capture.FieldSource.Label, field.Source);
    }

    [Then(@"hat der Entwurf keinen Alkoholgehalt")]
    public async Task ThenNoDraftAlcohol() =>
        Assert.Null((await world.Captures.GetAsync(world.LastDraft!.Id)).AlcoholPercent);

    // ----- helpers -----

    private static void AssertDetails(TastingDto t, int vintage, string alcohol, string rating)
    {
        Assert.Equal(vintage, t.Vintage);
        Assert.Equal(CommonSteps.ParseMoney(alcohol), t.AlcoholPercent);
        Assert.Equal(CommonSteps.ParseStars(rating), t.Rating);
    }

    private async Task<TastingDto> FindAsync(string name) =>
        (await world.Tastings.ListAsync()).Single(t => t.Name == name);

    private async Task<SaveTastingRequest> RequestAsync(Table table)
    {
        string? producer = null, name = null, note = null;
        int? vintage = null;
        decimal? alcohol = null;
        double? rating = null;
        DateTime? time = null;
        var grapes = new List<WineGrapeRequest>();

        foreach (var row in table.Rows)
        {
            var value = row["Wert"];
            switch (row["Feld"])
            {
                case "Weingut": producer = value; break;
                case "Name": name = value; break;
                case "Jahrgang": vintage = int.Parse(value, CultureInfo.InvariantCulture); break;
                case "Alkohol": alcohol = CommonSteps.ParseMoney(value); break;
                case "Bewertung": rating = CommonSteps.ParseStars(value); break;
                case "Notiz": note = value; break;
                case "Zeitpunkt": time = ParseTime(value); break;
                case "Rebsorten":
                    // "Merlot 60, Cabernet Franc 40": a trailing number is the share in percent.
                    foreach (var part in value.Split(',', StringSplitOptions.TrimEntries))
                    {
                        var words = part.Split(' ');
                        var hasPercent = int.TryParse(words[^1], out var percent);
                        var grapeName = string.Join(' ', hasPercent ? words[..^1] : words);
                        grapes.Add(new WineGrapeRequest(await GrapeIdAsync(grapeName), hasPercent ? percent : null));
                    }
                    break;
                case var f: throw new ArgumentException($"Unbekanntes Feld {f}");
            }
        }
        return new SaveTastingRequest(producer, name, vintage, alcohol, null, grapes, rating, note, time);
    }

    /// <summary>The grape of the logged-in user; another user's grape is passed by its id so the service rejects it.</summary>
    private async Task<Guid> GrapeIdAsync(string name)
    {
        var own = (await world.Grapes.ListAsync()).FirstOrDefault(g => g.Name == name);
        if (own is not null) return own.Id;
        if (world.Db.GrapeVarieties.FirstOrDefault(g => g.Name == name) is { } foreign) return foreign.Id;
        return (await world.Grapes.CreateAsync(new SaveOriginRequest(name))).Id;
    }

    /// <summary>"gestern 19:30" (local time of the test machine), "morgen" (a day from now).</summary>
    private static DateTime ParseTime(string text)
    {
        if (text == "morgen") return DateTime.UtcNow.AddDays(1);
        var parts = text.Split(' ');
        var day = DateTime.Today.AddDays(parts[0] == "gestern" ? -1 : 0);
        var time = TimeSpan.Parse(parts[1], CultureInfo.InvariantCulture);
        return DateTime.SpecifyKind(day + time, DateTimeKind.Local).ToUniversalTime();
    }
}
