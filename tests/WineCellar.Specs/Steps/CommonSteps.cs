using System.Globalization;
using Reqnroll;
using WineCellar.Domain;
using WineCellar.Specs.Support;

namespace WineCellar.Specs.Steps;

[Binding]
public class CommonSteps(TestWorld world)
{
    [Given(@"ich bin als ""([^""]*)"" angemeldet")]
    [When(@"ich bin als ""([^""]*)"" angemeldet")]
    [Then(@"ich bin als ""([^""]*)"" angemeldet")]
    [When(@"ich als ""([^""]*)"" angemeldet bin")]
    [Then(@"ich als ""([^""]*)"" angemeldet bin")]
    public async Task GivenLoggedIn(string name) => await world.LoginAsync(name);

    [Then(@"wird die Aktion abgelehnt mit ""([^""]*)""")]
    public void ThenRejected(string fragment)
    {
        Assert.NotNull(world.LastError);
        Assert.Contains(fragment, world.LastError!.Message, StringComparison.OrdinalIgnoreCase);
    }

    [Then(@"gelingt die Aktion")]
    public void ThenSucceeded() => Assert.Null(world.LastError);

    public static double ParseStars(string text) => text switch
    {
        "Top" => 6,
        "Hammer" => 7,
        _ => double.Parse(text.Replace(',', '.'), CultureInfo.InvariantCulture),
    };

    public static decimal ParseMoney(string text) =>
        decimal.Parse(text.Replace(',', '.'), CultureInfo.InvariantCulture);

    public static ConsumptionKind ParseKind(string text) => text switch
    {
        "Getrunken" => ConsumptionKind.Drunk,
        "Verkauft" => ConsumptionKind.Sold,
        "Verschenkt" => ConsumptionKind.Gifted,
        _ => throw new ArgumentException($"Unbekannte Art '{text}' (erlaubt: Getrunken, Verkauft, Verschenkt)")
    };
}
