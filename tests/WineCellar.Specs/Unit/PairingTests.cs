using WineCellar.Application.Pairing;
using WineCellar.Domain;
using WineCellar.Infrastructure.Pairing;

namespace WineCellar.Specs.Unit;

/// <summary>Answer reader and data mapping of the food pairing, without network access.</summary>
public class PairingTests
{
    private static readonly Guid Known = Guid.Parse("11111111-1111-1111-1111-111111111111");
    private static readonly Guid Other = Guid.Parse("22222222-2222-2222-2222-222222222222");

    [Fact]
    public void Reader_ReadsValidDishes()
    {
        var result = PairingResponseReader.Read("""{"items":[{"title":"Risotto","reason":"Säure passt."}]}""", 5, null);

        var item = Assert.Single(result.Items);
        Assert.Equal("Risotto", item.Title);
        Assert.Equal("Säure passt.", item.Reason);
        Assert.Null(item.WineId);
    }

    [Fact]
    public void Reader_AcceptsJsonInsideCodeFence()
    {
        var text = "```json\n{\"items\":[{\"title\":\"A\",\"reason\":\"b\"}]}\n```";
        Assert.Single(PairingResponseReader.Read(text, 5, null).Items);
    }

    [Fact]
    public void Reader_DropsUnknownWineId()
    {
        var text = $$"""{"items":[{"title":"A","reason":"x","wineId":"{{Known}}"},{"title":"B","reason":"y","wineId":"{{Other}}"},{"title":"C","reason":"z"}]}""";

        var result = PairingResponseReader.Read(text, 3, new HashSet<Guid> { Known });

        var item = Assert.Single(result.Items);
        Assert.Equal(Known, item.WineId);
    }

    [Fact]
    public void Reader_KeepsEachWineOnce()
    {
        var text = $$"""{"items":[{"title":"A","reason":"x","wineId":"{{Known}}"},{"title":"A2","reason":"y","wineId":"{{Known}}"}]}""";
        Assert.Single(PairingResponseReader.Read(text, 3, new HashSet<Guid> { Known }).Items);
    }

    [Fact]
    public void Reader_EnforcesUpperLimit()
    {
        var items = string.Join(",", Enumerable.Range(1, 9).Select(i => $$"""{"title":"G{{i}}","reason":"r"}"""));
        var result = PairingResponseReader.Read($$"""{"items":[{{items}}]}""", PairingLimits.Dishes, null);
        Assert.Equal(PairingLimits.Dishes, result.Items.Count);
    }

    [Fact]
    public void Reader_SkipsEntriesWithoutReason()
    {
        var result = PairingResponseReader.Read("""{"items":[{"title":"A"},{"title":"B","reason":"ok"}]}""", 5, null);
        Assert.Equal("B", Assert.Single(result.Items).Title);
    }

    [Fact]
    public void Reader_ReadsNoteOfEmptyList()
    {
        var result = PairingResponseReader.Read("""{"items":[],"note":"Nichts passt."}""", 3, new HashSet<Guid> { Known });
        Assert.Empty(result.Items);
        Assert.Equal("Nichts passt.", result.Note);
    }

    [Theory]
    [InlineData("das ist kein JSON")]
    [InlineData("{ kaputt")]
    [InlineData("""{"foo":1}""")]
    [InlineData("""{"items":"x"}""")]
    [InlineData("")]
    public void Reader_RejectsUnusableAnswer(string text) =>
        Assert.Throws<PairingUnavailableException>(() => PairingResponseReader.Read(text, 5, null));

    [Fact]
    public void Mapping_ContainsOnlyAllowedFields()
    {
        var catalog = new CatalogWine
        {
            Type = WineType.Red,
            Barcode = "9001234567890",
            DrinkFrom = 2024,
            DrinkUntil = 2040,
            LabelImageId = Guid.NewGuid(),
            Country = new Country(),
            Region = new Region(),
        };
        catalog.SetIdentity("Conterno", "Barolo", 2016, 750);
        catalog.Country.Rename("Italien");
        catalog.Region.Rename("Piemont");
        var wine = new Wine { Catalog = catalog, Notes = "GEHEIMNOTIZ", PurchasePrice = 987.65m };
        wine.SetQuantity(2);
        catalog.Grapes.Add(new WineGrape { Position = 0, Percent = 100, GrapeVariety = Grape("Nebbiolo") });

        var mapped = PairingWine.From(wine);
        var prompt = PairingPrompt.WinesInstruction("Braten", [mapped]) + PairingPrompt.DishesInstruction(mapped);

        Assert.Equal(["Id", "Name", "Vintage", "Producer", "Type", "Grapes", "Country", "Region", "DrinkFrom", "DrinkUntil", "Quantity"],
            typeof(PairingWine).GetProperties().Select(p => p.Name).Where(n => n != "EqualityContract"));
        Assert.Contains("Barolo", prompt);
        Assert.Contains("Nebbiolo 100 %", prompt);
        Assert.Contains("Piemont", prompt);
        Assert.DoesNotContain("GEHEIMNOTIZ", prompt);
        Assert.DoesNotContain("9001234567890", prompt);
        Assert.DoesNotContain("987", prompt);
    }

    [Fact]
    public void Prompt_LeavesMissingValuesOut()
    {
        var line = PairingPrompt.Describe(new PairingWine(Known, "Hauswein", null, null, WineType.White, [], null, null, null, null, 1));

        Assert.DoesNotContain("Jahrgang", line);
        Assert.DoesNotContain("Rebsorten", line);
        Assert.DoesNotContain("Region", line);
        Assert.DoesNotContain("Trinkfenster", line);
    }

    private static GrapeVariety Grape(string name)
    {
        var g = new GrapeVariety();
        g.Rename(name);
        return g;
    }
}
