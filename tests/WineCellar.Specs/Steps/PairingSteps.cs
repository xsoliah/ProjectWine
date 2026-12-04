using Microsoft.EntityFrameworkCore;
using Reqnroll;
using WineCellar.Application.Pairing;
using WineCellar.Specs.Support;

namespace WineCellar.Specs.Steps;

[Binding]
public class PairingSteps(TestWorld world)
{
    private DishSuggestionsDto? _dishes;
    private WineSuggestionsDto? _wines;

    [Given(@"der KI-Dienst ist nicht eingerichtet")]
    public void GivenNotConfigured() => world.PairingConfigured = false;

    [Given(@"der KI-Dienst ist nicht erreichbar")]
    public void GivenUnreachable() => world.PairingAgent.Fail = true;

    [When(@"ich passende Gerichte für den Wein ""([^""]*)"" vorschlagen lasse")]
    public async Task WhenDishes(string wineName)
    {
        // Looked up by name across all users on purpose: a foreign wine must still be refused by the service.
        var id = (await world.Db.Wines.AsNoTracking().SingleAsync(w => w.Catalog.Name == wineName)).Id;
        await world.TryAsync(async () => _dishes = await world.Pairing.DishesForWineAsync(id));
    }

    [When(@"ich für das Essen ""([^""]*)"" einen Wein vorschlagen lasse")]
    public async Task WhenWines(string meal) =>
        await world.TryAsync(async () => _wines = await world.Pairing.WinesForMealAsync(meal));

    [Then(@"erhalte ich (\d+) Gerichte, jeweils mit Begründung")]
    public void ThenDishes(int count)
    {
        Assert.Null(world.LastError);
        Assert.NotNull(_dishes);
        Assert.Equal(count, _dishes!.Items.Count);
        Assert.All(_dishes.Items, i =>
        {
            Assert.False(string.IsNullOrWhiteSpace(i.Title));
            Assert.False(string.IsNullOrWhiteSpace(i.Reason));
        });
    }

    [Then(@"wird der Wein ""([^""]*)"" vorgeschlagen")]
    public void ThenWineSuggested(string name)
    {
        Assert.Null(world.LastError);
        Assert.Contains(_wines!.Items, i => i.Name == name && !string.IsNullOrWhiteSpace(i.Reason));
    }

    [Then(@"es wird kein anderer Wein vorgeschlagen")]
    public void ThenNoOtherWine() => Assert.Single(_wines!.Items);

    [Then(@"wird kein Wein vorgeschlagen")]
    public void ThenNoWine()
    {
        Assert.Null(world.LastError);
        Assert.Empty(_wines!.Items);
    }

    [Then(@"ich sehe den Hinweis ""([^""]*)""")]
    public void ThenNote(string fragment) =>
        Assert.Contains(fragment, _wines!.Note, StringComparison.OrdinalIgnoreCase);

    [Then(@"es wurde keine Anfrage an den KI-Dienst gesendet")]
    public void ThenNoRequest() => Assert.Equal(0, world.PairingAgent.Calls);

    [Then(@"der Status meldet, dass die Funktion nicht verfügbar ist")]
    public void ThenStatusUnavailable() => Assert.False(world.Pairing.Status().Available);

    [Then(@"wurden nur die Weine ""([^""]*)"" an den KI-Dienst gesendet")]
    public void ThenOnlySent(string names) =>
        Assert.Equal(names.Split(',').Select(n => n.Trim()).Order(), world.PairingAgent.LastCellar!.Select(w => w.Name).Order());
}
