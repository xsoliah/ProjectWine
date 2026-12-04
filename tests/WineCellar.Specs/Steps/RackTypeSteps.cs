using Reqnroll;
using WineCellar.Application;
using WineCellar.Domain;
using WineCellar.Specs.Support;

namespace WineCellar.Specs.Steps;

[Binding]
public class RackTypeSteps(TestWorld world)
{
    private static RackType ParseType(string name) => name switch
    {
        "Geschlossen" => RackType.Closed,
        "Offen" => RackType.Open,
        "Metallgitter" => RackType.Metal,
        "Weinfass" => RackType.Barrel,
        _ => throw new ArgumentException($"Unbekannter Typ {name}"),
    };

    private static BarrelSize ParseSize(string word) => word == "großes" ? BarrelSize.Large : BarrelSize.Small;

    [When(@"ich ein Regal ""([^""]*)"" vom Typ ""([^""]*)"" mit Höhe (\d+) und Breite (\d+) anlege")]
    public async Task WhenCreateTyped(string name, string type, int height, int width) =>
        await world.TryAsync(async () => world.KnownRacks[name] =
            (await world.Racks.CreateAsync(new SaveRackRequest(name, height, width, ParseType(type)))).Id);

    [Given(@"ich habe ein (kleines|großes) Weinfass ""([^""]*)""")]
    public async Task GivenBarrel(string size, string name) =>
        world.KnownRacks[name] = (await world.Racks.CreateAsync(
            new SaveRackRequest(name, 0, 0, RackType.Barrel, ParseSize(size)))).Id;

    [When(@"ich ein (kleines|großes) Weinfass ""([^""]*)"" anlege")]
    public async Task WhenCreateBarrel(string size, string name) =>
        await world.TryAsync(() => GivenBarrel(size, name));

    [When(@"ich ein Weinfass ""([^""]*)"" ohne Größe anlege")]
    public async Task WhenCreateBarrelWithoutSize(string name) =>
        await world.TryAsync(async () => world.KnownRacks[name] =
            (await world.Racks.CreateAsync(new SaveRackRequest(name, 0, 0, RackType.Barrel))).Id);

    [When(@"ich den Typ von ""([^""]*)"" auf ""([^""]*)"" ändere")]
    public async Task WhenChangeType(string name, string type) =>
        await world.TryAsync(async () =>
        {
            var rack = await world.Racks.GetAsync(world.KnownRacks[name]);
            var t = ParseType(type);
            await world.Racks.UpdateAsync(rack.Id, new SaveRackRequest(rack.Name, rack.Height, rack.Width, t,
                t == RackType.Barrel ? BarrelSize.Small : null));
        });

    [Then(@"hat das Regal ""([^""]*)"" den Typ ""([^""]*)""")]
    public async Task ThenType(string name, string type)
    {
        var rack = Assert.Single(await world.Racks.ListAsync(), r => r.Name == name);
        Assert.Equal(ParseType(type), rack.Type);
        Assert.Equal(ParseType(type), (await world.Racks.GetAsync(rack.Id)).Type);
    }

    [Then(@"hat das Fass ""([^""]*)"" die Lagen ""([^""]*)""")]
    public async Task ThenLayers(string name, string expected)
    {
        var rack = await world.Racks.GetAsync(world.KnownRacks[name]);
        var widths = BarrelLayout.RowWidths(rack.BarrelSize!.Value);
        var half = widths.Count / 2;
        Assert.Equal(expected, $"{string.Join(", ", widths.Take(half))} | {string.Join(", ", widths.Skip(half))}");
    }

    [Then(@"werden für ""([^""]*)"" (\d+) Plätze vorgeschlagen, alle im Fass")]
    public async Task ThenSuggestedInBarrel(string wine, int count)
    {
        var suggestion = await world.Suggestions.SuggestAsync((await world.FindWineAsync(wine)).Id, null);
        Assert.Equal(count, suggestion.Slots.Count);
        Assert.All(suggestion.Slots, s => Assert.True(BarrelLayout.Contains(BarrelSize.Small, s.Row, s.Column)));
        Assert.Equal(count, suggestion.Slots.Select(s => (s.Row, s.Column)).Distinct().Count());
    }
}
