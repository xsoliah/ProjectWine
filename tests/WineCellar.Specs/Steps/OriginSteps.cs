using Reqnroll;
using WineCellar.Application;
using WineCellar.Specs.Support;

namespace WineCellar.Specs.Steps;

[Binding]
public class OriginSteps(TestWorld world)
{
    // ----- Given -----

    [Given(@"ich habe das Land ""([^""]*)""")]
    public async Task GivenCountry(string country) => await EnsureCountryAsync(country);

    [Given(@"^""([^""]*)"" hat die Region(?:en)? (.+)$")]
    public async Task GivenRegions(string country, string regions)
    {
        foreach (var region in SplitList(regions))
            await EnsureRegionAsync(country, region);
    }

    [Given(@"die externe Datenbank kennt den Barcode ""([^""]*)"" als ""([^""]*)"" aus ""([^""]*)""")]
    public void GivenExternalWithCountry(string barcode, string name, string country) =>
        world.ExternalBarcodes.Add(barcode, new WineDraft(Name: name, Country: country));

    // ----- When -----

    [When(@"ich das Land ""([^""]*)"" anlege")]
    public async Task WhenCreateCountry(string name) =>
        await world.TryAsync(async () => Remember(world.KnownCountries, await world.Origins.CreateCountryAsync(new SaveOriginRequest(name))));

    [When(@"ich unter ""([^""]*)"" die Region ""([^""]*)"" anlege")]
    public async Task WhenCreateRegion(string country, string name) =>
        await world.TryAsync(async () =>
        {
            var countryId = await CountryIdAsync(country);
            Remember(world.KnownRegions, await world.Origins.CreateRegionAsync(countryId, new SaveOriginRequest(name)));
        });

    [When(@"ich einen Wein ""([^""]*)"" mit dem Land ""([^""]*)"" und der Region ""([^""]*)"" speichere")]
    public async Task WhenSaveWithCountryAndRegion(string wine, string country, string region) =>
        await world.TryAsync(async () => await world.Wines.CreateAsync(new SaveWineRequest(
            Barcode: null, Name: wine, CountryId: await CountryIdAsync(country), RegionId: await RegionIdAsync(region))));

    [When(@"ich einen Wein ""([^""]*)"" nur mit dem Land ""([^""]*)"" speichere")]
    [When(@"ich einem Wein ""([^""]*)"" das Land ""([^""]*)"" zuweise")]
    public async Task WhenSaveWithCountry(string wine, string country) =>
        await world.TryAsync(async () => await world.Wines.CreateAsync(new SaveWineRequest(
            Barcode: null, Name: wine, CountryId: await CountryIdAsync(country))));

    [When(@"ich einen Wein ""([^""]*)"" mit der Region ""([^""]*)"", aber ohne Land speichere")]
    public async Task WhenSaveWithRegionOnly(string wine, string region) =>
        await world.TryAsync(async () => await world.Wines.CreateAsync(new SaveWineRequest(
            Barcode: null, Name: wine, RegionId: await RegionIdAsync(region))));

    [When(@"ich das Land ""([^""]*)"" in ""([^""]*)"" umbenenne")]
    public async Task WhenRenameCountry(string from, string to) =>
        await world.TryAsync(async () => await world.Origins.RenameCountryAsync(await CountryIdAsync(from), new SaveOriginRequest(to)));

    [When(@"ich die Region ""([^""]*)"" in ""([^""]*)"" umbenenne")]
    public async Task WhenRenameRegion(string from, string to) =>
        await world.TryAsync(async () => await world.Origins.RenameRegionAsync(await RegionIdAsync(from), new SaveOriginRequest(to)));

    [When(@"ich das Land ""([^""]*)"" in ""([^""]*)"" zusammenführe")]
    public async Task WhenMergeCountry(string source, string target) =>
        await world.TryAsync(async () =>
            await world.Origins.MergeCountryAsync(await CountryIdAsync(source), await CountryIdAsync(target)));

    [When(@"ich die Region ""([^""]*)"" in ""([^""]*)"" zusammenführe")]
    public async Task WhenMergeRegion(string source, string target) =>
        await world.TryAsync(async () =>
            await world.Origins.MergeRegionAsync(await RegionIdAsync(source), await RegionIdAsync(target)));

    [When(@"ich das Land ""([^""]*)"" lösche")]
    public async Task WhenDeleteCountry(string name) =>
        await world.TryAsync(async () => await world.Origins.DeleteCountryAsync(await CountryIdAsync(name)));

    [When(@"ich die Region ""([^""]*)"" lösche")]
    public async Task WhenDeleteRegion(string name) =>
        await world.TryAsync(async () => await world.Origins.DeleteRegionAsync(await RegionIdAsync(name)));

    // ----- Then -----

    [Then(@"wird die Aktion abgelehnt")]
    public void ThenRejected() => Assert.NotNull(world.LastError);

    [Then(@"^wird die Aktion als Konflikt abgelehnt$")]
    public void ThenConflict() => Assert.IsType<ConflictException>(world.LastError);

    [Then(@"^wird die Aktion als Konflikt abgelehnt mit ""([^""]*)""$")]
    public void ThenConflictWith(string fragment)
    {
        ThenConflict();
        Assert.Contains(fragment, world.LastError!.Message, StringComparison.OrdinalIgnoreCase);
    }

    [Then(@"zeigt meine Herkunftsliste ""([^""]*)""")]
    public async Task ThenOriginList(string expected) =>
        Assert.Equal(expected, Format(await world.Origins.ListAsync()));

    [Then(@"enthält meine Länderliste ""([^""]*)""")]
    public async Task ThenListContains(string country) =>
        Assert.Contains(await world.Origins.ListAsync(), c => c.Name == country);

    [Then(@"enthält meine Länderliste genau einmal ""([^""]*)""")]
    public async Task ThenListContainsOnce(string country) =>
        Assert.Single(await world.Origins.ListAsync(), c => c.Name == country);

    [When(@"ich einen Wein ""([^""]*)"" nur mit dem Landesnamen ""([^""]*)"" speichere")]
    public async Task WhenSaveWithCountryName(string wine, string country) =>
        await world.TryAsync(async () => await world.Wines.CreateAsync(new SaveWineRequest(Barcode: null, Name: wine, CountryName: country)));

    [Then(@"hat mein Wein ""([^""]*)"" das Land ""([^""]*)""")]
    public async Task ThenWineHasCountry(string wine, string country)
    {
        Assert.Null(world.LastError);
        Assert.Equal(country, (await world.FindWineAsync(wine)).Country?.Name);
    }

    [Then(@"enthält meine Länderliste nicht ""([^""]*)""")]
    public async Task ThenListDoesNotContain(string country) =>
        Assert.DoesNotContain(await world.Origins.ListAsync(), c => c.Name == country);

    [Then(@"gibt es kein Land ""([^""]*)""")]
    public async Task ThenNoCountry(string country) => await ThenListDoesNotContain(country);

    [Then(@"gibt es keine Region ""([^""]*)""")]
    public async Task ThenNoRegion(string region) =>
        Assert.DoesNotContain(await world.Origins.ListAsync(), c => c.Regions.Any(r => r.Name == region));

    [Then(@"zeigt der Wein ""([^""]*)"" die Herkunft ""([^""]*)""")]
    [Then(@"hat der Wein ""([^""]*)"" die Herkunft ""([^""]*)""")]
    public async Task ThenWineOrigin(string wine, string expected)
    {
        var dto = await world.FindWineAsync(wine);
        // Region, its parent regions, country.
        var regions = (await world.Origins.ListAsync()).SelectMany(c => c.Regions).ToDictionary(r => r.Id);
        var parts = new List<string>();
        for (var id = dto.Region?.Id; id is { } rid; id = regions[rid].ParentRegionId) parts.Add(regions[rid].Name);
        if (dto.Country is not null) parts.Add(dto.Country.Name);
        Assert.Equal(expected, string.Join(", ", parts));
    }

    [Then(@"ist im Vorschlag das Land ""([^""]*)"" ausgewählt")]
    public async Task ThenDraftCountrySelected(string country)
    {
        Assert.NotNull(world.LastLookup);
        Assert.Equal(await CountryIdAsync(country), world.LastLookup!.DraftCountryId);
    }

    [Then(@"schlägt der Vorschlag das neue Land ""([^""]*)"" vor")]
    public async Task ThenDraftSuggestsNewCountry(string country)
    {
        Assert.NotNull(world.LastLookup?.Draft);
        Assert.Null(world.LastLookup!.DraftCountryId);
        Assert.Equal(country, world.LastLookup.Draft!.Country);
        await ThenNoCountry(country); // nothing is created without confirmation
    }

    // ----- Hierarchy, auto-create, aliases -----

    private ResolvedOriginDto? _lastResolve;

    [Given(@"^""([^""]*)"" liegt in ""([^""]*)"" in ""([^""]*)""$")]
    public async Task GivenNested(string child, string parent, string country)
    {
        var parentId = await EnsureRegionAsync(country, parent);
        var countryId = await EnsureCountryAsync(country);
        var existing = (await world.Origins.ListAsync()).SelectMany(c => c.Regions)
            .FirstOrDefault(r => r.Name.Equals(child, StringComparison.OrdinalIgnoreCase));
        if (existing is null)
            Remember(world.KnownRegions, await world.Origins.CreateRegionAsync(countryId, new SaveOriginRequest(child), parentId));
        else
            await world.Origins.SetParentAsync(existing.Id, parentId);
    }

    [When(@"ich den Wein ""([^""]*)"" mit Land ""([^""]*)"" und Region ""([^""]*)"" als Text speichere")]
    public async Task WhenSaveByText(string wine, string country, string region) =>
        await world.TryAsync(async () => await world.Wines.CreateAsync(new SaveWineRequest(
            Barcode: null, Name: wine, CountryName: country, RegionName: region)));

    [When(@"ich im Formular Land ""([^""]*)"" und Region ""([^""]*)"" prüfe")]
    public async Task WhenResolve(string country, string region) =>
        _lastResolve = await world.Origins.ResolveAsync(new ResolveOriginRequest(null, country, region));

    [When(@"ich unter ""([^""]*)"" die Unterregion ""([^""]*)"" anlege")]
    public async Task WhenCreateSubRegion(string parent, string name) =>
        await world.TryAsync(async () =>
        {
            var parentRegion = (await world.Origins.ListAsync()).SelectMany(c => c.Regions.Select(r => (Country: c, Region: r)))
                .First(x => x.Region.Name == parent);
            Remember(world.KnownRegions,
                await world.Origins.CreateRegionAsync(parentRegion.Country.Id, new SaveOriginRequest(name), parentRegion.Region.Id));
        });

    [When(@"ich ""([^""]*)"" unter ""([^""]*)"" einordne")]
    public async Task WhenSetParent(string child, string parent) =>
        await world.TryAsync(async () =>
            await world.Origins.SetParentAsync(await RegionIdAsync(child), await RegionIdAsync(parent)));

    [When(@"ich der Region ""([^""]*)"" den Alias ""([^""]*)"" hinzufüge")]
    public async Task WhenAddAlias(string region, string alias) =>
        await world.TryAsync(async () =>
            await world.Origins.AddRegionAliasAsync(await RegionIdAsync(region), new SaveOriginRequest(alias)));

    [Then(@"hat ""([^""]*)"" die Unterregion ""([^""]*)"" auf oberster Ebene")]
    public async Task ThenTopLevel(string country, string region)
    {
        var c = (await world.Origins.ListAsync()).Single(x => x.Name == country);
        Assert.Null(c.Regions.Single(r => r.Name == region).ParentRegionId);
    }

    [Then(@"hat ""([^""]*)"" die Elternregion ""([^""]*)""")]
    public async Task ThenParent(string child, string parent)
    {
        var regions = (await world.Origins.ListAsync()).SelectMany(c => c.Regions).ToList();
        var parentId = regions.Single(r => r.Name == parent).Id;
        Assert.Equal(parentId, regions.Single(r => r.Name == child).ParentRegionId);
    }

    [Then(@"kündigt das Formular die neue Region ""([^""]*)"" an")]
    public void ThenAnnouncesNewRegion(string region)
    {
        Assert.NotNull(_lastResolve);
        Assert.Equal(region, _lastResolve!.NewRegion);
    }

    [Then(@"schlägt das Formular die Region ""([^""]*)"" vor")]
    public void ThenSuggestsRegion(string region)
    {
        Assert.NotNull(_lastResolve);
        Assert.Equal(region, _lastResolve!.RegionSuggestion?.Name);
    }

    [Then(@"schlägt das Formular keine Region vor")]
    public void ThenNoRegionSuggestion()
    {
        Assert.NotNull(_lastResolve);
        Assert.Null(_lastResolve!.RegionSuggestion);
    }

    [Then(@"es wurde noch nichts angelegt: keine Region ""([^""]*)""")]
    public async Task ThenNothingCreated(string region) => await ThenNoRegion(region);

    [Then(@"zeigt die Region ""([^""]*)"" (\d+) Weine, davon (\d+) direkt")]
    public async Task ThenCounts(string region, int total, int direct)
    {
        var r = (await world.Origins.ListAsync()).SelectMany(c => c.Regions).Single(x => x.Name == region);
        Assert.Equal((total, direct), (r.WineCount, r.DirectWineCount));
    }

    [Then(@"ist ""([^""]*)"" ein Alias der Region ""([^""]*)""")]
    public async Task ThenAlias(string alias, string region)
    {
        var r = (await world.Origins.ListAsync()).SelectMany(c => c.Regions).Single(x => x.Name == region);
        Assert.Contains(r.Aliases!, a => a.Name == alias);
    }

    // ----- Helpers (also used by the statistics steps) -----

    public async Task<Guid> EnsureCountryAsync(string name)
    {
        var own = (await world.Origins.ListAsync()).FirstOrDefault(c => c.Name.Equals(name, StringComparison.OrdinalIgnoreCase));
        if (own is not null) return own.Id;
        var created = await world.Origins.CreateCountryAsync(new SaveOriginRequest(name));
        Remember(world.KnownCountries, created);
        return created.Id;
    }

    public async Task<Guid> EnsureRegionAsync(string country, string region)
    {
        var countryId = await EnsureCountryAsync(country);
        var own = (await world.Origins.ListAsync()).Single(c => c.Id == countryId).Regions
            .FirstOrDefault(r => r.Name.Equals(region, StringComparison.OrdinalIgnoreCase));
        if (own is not null) return own.Id;
        var created = await world.Origins.CreateRegionAsync(countryId, new SaveOriginRequest(region));
        Remember(world.KnownRegions, created);
        return created.Id;
    }

    /// <summary>Own country by name; falls back to one created by another user (to test isolation).</summary>
    private async Task<Guid> CountryIdAsync(string name)
    {
        var own = (await world.Origins.ListAsync()).FirstOrDefault(c => c.Name == name);
        return own?.Id ?? world.KnownCountries[name];
    }

    private async Task<Guid> RegionIdAsync(string name)
    {
        var own = (await world.Origins.ListAsync()).SelectMany(c => c.Regions).FirstOrDefault(r => r.Name == name);
        return own?.Id ?? world.KnownRegions[name];
    }

    private static void Remember(Dictionary<string, Guid> known, OriginRefDto origin) => known[origin.Name] = origin.Id;

    private static IEnumerable<string> SplitList(string text) =>
        text.Split([",", " und "], StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Select(s => s.Trim('"'));

    private static string Format(IEnumerable<CountryDto> countries) =>
        string.Join("; ", countries.Select(c =>
            c.Regions.Count == 0 ? c.Name : $"{c.Name} ({string.Join(", ", c.Regions.Select(r => r.Name))})"));
}
