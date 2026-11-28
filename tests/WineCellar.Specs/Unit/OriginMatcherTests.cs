using WineCellar.Application;
using WineCellar.Domain;

namespace WineCellar.Specs.Unit;

public class OriginMatcherTests
{
    private static MatchLevel Level(string a, string b) => OriginMatcher.Compare(OriginName.Fold(a), OriginName.Fold(b)).Level;

    [Theory]
    [InlineData("Médoc", "MEDOC")]
    [InlineData("Côtes-du-Rhône", "COTES DU RHONE")]
    [InlineData("  Grüner   Veltliner ", "GRUNER VELTLINER")]
    [InlineData("Weißburgunder", "WEISSBURGUNDER")]
    public void Fold_ignores_case_accents_and_punctuation(string input, string expected) =>
        Assert.Equal(expected, OriginName.Fold(input));

    [Theory]
    [InlineData("Toscana", "Toskana")]
    [InlineData("Tuscany", "Toskana")]
    [InlineData("Venezia", "Venezien")]
    [InlineData("Italy", "Italien")]
    [InlineData("Piemonte", "Piemont")]
    [InlineData("Bordeau", "Bordeaux")]
    public void Known_variants_and_small_typos_are_certain(string a, string b) =>
        Assert.Equal(MatchLevel.Certain, Level(a, b));

    [Theory]
    [InlineData("Rhône", "Côtes du Rhône")]
    [InlineData("Rioja", "Rioja Alta")]
    public void Part_of_a_longer_name_is_only_a_suggestion(string a, string b) =>
        Assert.Equal(MatchLevel.Unsure, Level(a, b));

    [Theory]
    [InlineData("Piemont", "Toskana")]
    [InlineData("Côte Rôtie", "Côtes du Rhône")]
    [InlineData("Barolo", "Barbaresco")]
    [InlineData("Frankreich", "Spanien")]
    public void Different_places_do_not_match(string a, string b) =>
        Assert.Equal(MatchLevel.None, Level(a, b));

    [Theory]
    [InlineData("Bolgheri (Toskana)", "Bolgheri", "Toskana")]
    [InlineData("Bolgheri, Toskana", "Bolgheri", "Toskana")]
    [InlineData("Bolgheri - Toskana", "Bolgheri", "Toskana")]
    [InlineData("Collio (Friaul)", "Collio", "Friaul")]
    public void Split_finds_sub_region_and_parent(string text, string name, string parent) =>
        Assert.Equal((name, parent), OriginMatcher.Split(text));

    [Theory]
    [InlineData("Rosso (trocken)")]
    [InlineData("Barolo DOCG")]
    [InlineData("Chianti Classico 2019")]
    [InlineData("Bolgheri (2019)")]
    public void Split_leaves_non_place_additions_alone(string text) =>
        Assert.Equal((text, (string?)null), OriginMatcher.Split(text));

    [Fact]
    public void Find_prefers_alias_and_reports_suggestions()
    {
        var toskana = new OriginCandidate(Guid.NewGuid(), "Toskana", ["Chiantiland"]);
        var rhone = new OriginCandidate(Guid.NewGuid(), "Côtes du Rhône", []);

        Assert.Same(toskana, OriginMatcher.Find("chiantiland", [rhone, toskana]).Certain);
        var match = OriginMatcher.Find("Rhône", [toskana, rhone]);
        Assert.Null(match.Certain);
        Assert.Same(rhone, match.Suggestion);
    }
}
