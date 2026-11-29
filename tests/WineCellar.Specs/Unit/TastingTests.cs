using WineCellar.Application;
using WineCellar.Domain;

namespace WineCellar.Specs.Unit;

public class FuzzyWineMatcherTests
{
    private static WineCandidate Wine(string? producer, string? name, int? vintage = null,
        TastingSuggestionSource source = TastingSuggestionSource.Cellar) =>
        new(producer, name, vintage, null, null, [], source, DateTime.UtcNow);

    private static readonly WineCandidate[] Known =
    [
        Wine("Tenuta San Guido", "Sassicaia", 2021),
        Wine("Weingut Prager", "Grüner Veltliner Smaragd", 2022),
        Wine("Château Margaux", "Margaux", 2015),
        Wine("Moric", "Blaufränkisch Alte Reben"),
    ];

    [Theory]
    [InlineData("sassicaia", "Sassicaia")]
    [InlineData("sasicaia", "Sassicaia")]
    [InlineData("SASSICAIA", "Sassicaia")]
    [InlineData("tenuta san guid", "Sassicaia")]
    [InlineData("san guido sassicaia", "Sassicaia")]
    [InlineData("smaragd gruner", "Grüner Veltliner Smaragd")]
    [InlineData("grüner veltliner", "Grüner Veltliner Smaragd")]
    [InlineData("prager", "Grüner Veltliner Smaragd")]
    [InlineData("chateau margo", "Margaux")]
    [InlineData("blaufrankisch", "Blaufränkisch Alte Reben")]
    public void Finds_the_wine_despite_typos_accents_and_word_order(string typed, string expected)
    {
        var result = FuzzyWineMatcher.Search(typed, Known);
        Assert.NotEmpty(result);
        Assert.Equal(expected, result[0].Name);
    }

    [Theory]
    [InlineData("bela rex gesellman")]
    [InlineData("gesellman bela rex")]
    [InlineData("bela rex")]
    public void Finds_bela_rex_despite_two_typos(string typed)
    {
        Assert.NotEmpty(FuzzyWineMatcher.Search(typed, [Wine("Gesellmann", "Bela Rex", 2019)]));
        Assert.NotEmpty(FuzzyWineMatcher.Search(typed, [Wine("Gesellmann", "Bella Rex", 2019)]));
    }

    [Theory]
    [InlineData("Zweigelt Rubin Carnuntum")]
    [InlineData("xyz")]
    [InlineData("")]
    [InlineData("   ")]
    public void Unknown_text_has_no_suggestion(string typed) =>
        Assert.Empty(FuzzyWineMatcher.Search(typed, Known));

    [Fact]
    public void Same_wine_from_several_sources_appears_once_and_fills_gaps()
    {
        var cellar = Wine("Tenuta San Guido", "Sassicaia", 2021);
        var tasting = cellar with { AlcoholPercent = 13.5m, Source = TastingSuggestionSource.Tasting };

        var result = FuzzyWineMatcher.Search("sassicaia", [cellar, tasting]);

        var only = Assert.Single(result);
        Assert.Equal(TastingSuggestionSource.Tasting, only.Source);
        Assert.Equal(13.5m, only.AlcoholPercent);
    }

    [Fact]
    public void Different_vintages_are_different_suggestions()
    {
        var result = FuzzyWineMatcher.Search("sassicaia",
            [Wine("Tenuta San Guido", "Sassicaia", 2020), Wine("Tenuta San Guido", "Sassicaia", 2021)]);
        Assert.Equal(2, result.Count);
    }

    [Fact]
    public void Returns_at_most_the_maximum_best_first()
    {
        var many = Enumerable.Range(0, 20).Select(i => Wine("Weingut", $"Riesling {i}")).ToList();
        many.Add(Wine("Weingut", "Riesling"));

        var result = FuzzyWineMatcher.Search("riesling", many);

        Assert.Equal(FuzzyWineMatcher.MaxResults, result.Count);
        Assert.Equal("Riesling", result[0].Name);
    }

    [Theory]
    [InlineData("Grüner Veltliner", "gruner veltliner")]
    [InlineData("Straße-Süd!", "strasse sud")]
    public void Tokenize_removes_case_accents_and_punctuation(string text, string expected) =>
        Assert.Equal(expected, string.Join(' ', FuzzyWineMatcher.Tokenize(text)));

    [Fact]
    public void Distance_stops_early_above_the_limit()
    {
        Assert.Equal(1, FuzzyWineMatcher.Distance("sasicaia", "sassicaia", 2));
        Assert.Equal(3, FuzzyWineMatcher.Distance("abcdef", "uvwxyz", 2));
    }
}

public class TastingRulesTests
{
    private static readonly DateTime Now = new(2026, 11, 29, 20, 0, 0, DateTimeKind.Utc);

    private static Tasting Create(
        string? producer = "Tenuta San Guido", string? name = "Sassicaia", int? vintage = 2021,
        decimal? alcohol = 13.5m, double? rating = 7, string? note = null, DateTime? tasted = null)
    {
        var t = new Tasting();
        t.Update(producer, name, vintage, alcohol, WineType.Red, rating, note, tasted ?? Now, Now);
        return t;
    }

    [Fact]
    public void Valid_entry_is_stored_trimmed()
    {
        var t = Create(producer: "  Tenuta San Guido ", name: " ");
        Assert.Equal("Tenuta San Guido", t.Producer);
        Assert.Null(t.Name);
    }

    [Fact]
    public void Producer_or_name_is_required() =>
        Assert.Throws<DomainException>(() => Create(producer: " ", name: null));

    [Theory]
    [InlineData(-0.1)]
    [InlineData(25.1)]
    [InlineData(40)]
    public void Alcohol_must_be_between_0_and_25(double alcohol) =>
        Assert.Throws<DomainException>(() => Create(alcohol: (decimal)alcohol));

    [Fact]
    public void Alcohol_is_rounded_to_one_decimal() =>
        Assert.Equal(13.5m, Create(alcohol: 13.46m).AlcoholPercent);

    [Theory]
    [InlineData(1799)]
    [InlineData(2027)]
    public void Vintage_must_be_plausible(int vintage) =>
        Assert.Throws<DomainException>(() => Create(vintage: vintage));

    [Theory]
    [InlineData(0.5)]
    [InlineData(4.5)]
    [InlineData(5)]
    [InlineData(6)]
    [InlineData(7)]
    public void Rating_accepts_the_app_scale(double rating) => Assert.Equal(rating, Create(rating: rating).Rating);

    [Theory]
    [InlineData(0)]
    [InlineData(5.3)]
    [InlineData(5.5)]
    [InlineData(8)]
    public void Rating_rejects_values_outside_the_scale(double rating) =>
        Assert.Throws<DomainException>(() => Create(rating: rating));

    [Fact]
    public void Tasting_time_may_not_lie_in_the_future()
    {
        Assert.Throws<DomainException>(() => Create(tasted: Now.AddHours(1)));
        Create(tasted: Now.AddMinutes(2)); // within the clock tolerance
    }

    [Fact]
    public void Note_is_limited()
    {
        Assert.Throws<DomainException>(() => Create(note: new string('x', Tasting.MaxNoteLength + 1)));
        Create(note: new string('x', Tasting.MaxNoteLength));
    }

    [Fact]
    public void Grapes_keep_their_order_and_reject_duplicates()
    {
        var t = Create();
        var a = Guid.NewGuid();
        var b = Guid.NewGuid();
        t.SetGrapes([new GrapeShare(b, 60), new GrapeShare(a, null)]);
        Assert.Equal([b, a], t.Grapes.Select(g => g.GrapeVarietyId));

        t.SetGrapes([new GrapeShare(a, 100)]);
        Assert.Equal([a], t.Grapes.Select(g => g.GrapeVarietyId));
        Assert.Equal(100, Assert.Single(t.Grapes).Percent);

        Assert.Throws<DomainException>(() => t.SetGrapes([new GrapeShare(a, null), new GrapeShare(a, null)]));
        Assert.Throws<DomainException>(() => t.SetGrapes([new GrapeShare(a, 70), new GrapeShare(b, 40)]));
        Assert.Throws<DomainException>(() => t.SetGrapes([new GrapeShare(a, 0)]));
    }
}
