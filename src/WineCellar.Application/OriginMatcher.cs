using System.Text.RegularExpressions;
using WineCellar.Domain;

namespace WineCellar.Application;

/// <summary>How well a typed name fits an existing origin.</summary>
public enum MatchLevel
{
    None,

    /// <summary>Similar enough to suggest, but never used without the user's consent.</summary>
    Unsure,

    /// <summary>Same name, alias, known language variant or a one-letter difference: used without asking.</summary>
    Certain,
}

/// <summary>A known origin (country or region) with its aliases, as input for the matcher.</summary>
public sealed record OriginCandidate(Guid Id, string Name, IReadOnlyList<string> Aliases);

public sealed record OriginMatch(OriginCandidate? Certain, OriginCandidate? Suggestion);

/// <summary>Pure matching rules for countries and regions (no database access).</summary>
public static partial class OriginMatcher
{
    /// <summary>Known language variants; every group names the same place.</summary>
    private static readonly string[][] SynonymGroups =
    [
        // countries
        ["Italien", "Italy", "Italia", "Italie"],
        ["Frankreich", "France"],
        ["Spanien", "Spain", "España", "Espana"],
        ["Deutschland", "Germany", "Allemagne", "Alemania"],
        ["Österreich", "Austria", "Oesterreich", "Autriche"],
        ["Schweiz", "Switzerland", "Suisse", "Svizzera"],
        ["Portugal"],
        ["Griechenland", "Greece", "Grecia"],
        ["Ungarn", "Hungary", "Magyarország"],
        ["Vereinigte Staaten", "USA", "US", "United States", "United States of America", "Vereinigte Staaten von Amerika"],
        ["Südafrika", "South Africa", "Suedafrika", "Afrique du Sud"],
        ["Neuseeland", "New Zealand"],
        ["Australien", "Australia"],
        ["Chile"],
        ["Argentinien", "Argentina"],
        ["Rumänien", "Romania"],
        ["Kroatien", "Croatia", "Hrvatska"],
        ["Slowenien", "Slovenia"],
        ["Großbritannien", "Vereinigtes Königreich", "United Kingdom", "UK", "Great Britain", "England"],

        // regions
        ["Toskana", "Toscana", "Tuscany", "Toscane"],
        ["Piemont", "Piemonte", "Piedmont"],
        ["Venetien", "Venezien", "Venezia", "Veneto", "Venice"],
        ["Sizilien", "Sicilia", "Sicily", "Sicile"],
        ["Sardinien", "Sardegna", "Sardinia"],
        ["Lombardei", "Lombardia", "Lombardy"],
        ["Apulien", "Puglia", "Apulia"],
        ["Kampanien", "Campania"],
        ["Friaul", "Friuli", "Friuli-Venezia Giulia", "Friaul-Julisch Venetien"],
        ["Südtirol", "Alto Adige", "South Tyrol", "Trentino-Südtirol"],
        ["Emilia-Romagna", "Emilia Romagna"],
        ["Umbrien", "Umbria"],
        ["Latium", "Lazio"],
        ["Marken", "Marche"],
        ["Abruzzen", "Abruzzo"],
        ["Burgund", "Bourgogne", "Burgundy"],
        ["Elsass", "Alsace"],
        ["Champagne", "Champagner"],
        ["Loire", "Loiretal", "Loire Valley", "Val de Loire"],
        ["Rhône", "Rhone", "Rhonetal", "Rhône Valley"],
        ["Languedoc", "Languedoc-Roussillon"],
        ["Provence"],
        ["Bordeaux"],
        ["Kastilien", "Castilla", "Castile"],
        ["Katalonien", "Cataluña", "Catalunya", "Catalonia"],
        ["Andalusien", "Andalucía", "Andalucia", "Andalusia"],
        ["Rheingau"],
        ["Mosel", "Moselle"],
        ["Pfalz", "Palatinate"],
        ["Rheinhessen"],
        ["Franken", "Franconia"],
        ["Baden"],
        ["Württemberg", "Wuerttemberg"],
        ["Steiermark", "Styria", "Štajerska"],
        ["Niederösterreich", "Lower Austria"],
        ["Burgenland"],
        ["Kalifornien", "California"],
        ["Oregon"],
        ["Washington"],
        ["Douro", "Duero"],
        ["Dão", "Dao"],
        ["Marlborough"],
        ["Barossa Valley", "Barossa"],
        ["Mendoza"],
    ];

    private static readonly Dictionary<string, int> GroupOf = BuildGroupIndex();

    private static Dictionary<string, int> BuildGroupIndex()
    {
        var map = new Dictionary<string, int>();
        for (var i = 0; i < SynonymGroups.Length; i++)
            foreach (var name in SynonymGroups[i])
                map.TryAdd(OriginName.Fold(name), i);
        return map;
    }

    private static int? GroupFor(string folded) => GroupOf.TryGetValue(folded, out var g) ? g : null;

    /// <summary>Finds the best certain match, otherwise the best suggestion, among <paramref name="candidates"/>.</summary>
    public static OriginMatch Find(string text, IEnumerable<OriginCandidate> candidates)
    {
        var folded = OriginName.Fold(text);
        if (folded.Length == 0) return new OriginMatch(null, null);

        OriginCandidate? suggestion = null;
        var suggestionDistance = int.MaxValue;
        foreach (var candidate in candidates)
        {
            var level = MatchLevel.None;
            var distance = int.MaxValue;
            foreach (var name in candidate.Aliases.Prepend(candidate.Name))
            {
                var (l, d) = Compare(folded, OriginName.Fold(name));
                if (l > level || (l == level && d < distance)) (level, distance) = (l, d);
            }

            if (level == MatchLevel.Certain) return new OriginMatch(candidate, null);
            if (level == MatchLevel.Unsure && distance < suggestionDistance)
                (suggestion, suggestionDistance) = (candidate, distance);
        }
        return new OriginMatch(null, suggestion);
    }

    /// <summary>Compares two folded names.</summary>
    public static (MatchLevel Level, int Distance) Compare(string a, string b)
    {
        if (a == b) return (MatchLevel.Certain, 0);
        if (GroupFor(a) is { } ga && GroupFor(b) is { } gb && ga == gb) return (MatchLevel.Certain, 0);

        var longest = Math.Max(a.Length, b.Length);
        var distance = Levenshtein(a, b);
        if (distance <= 1 && longest >= 6) return (MatchLevel.Certain, distance);
        if (distance <= 1 || (distance == 2 && longest >= 8) || (distance == 3 && longest >= 12))
            return (MatchLevel.Unsure, distance);

        // One name is a whole-word part of the other ("Rhône" in "Côtes du Rhône").
        var (shorter, longer) = a.Length <= b.Length ? (a, b) : (b, a);
        if (shorter.Length >= 5)
        {
            var longerWords = longer.Split(' ');
            if (shorter.Split(' ').All(w => longerWords.Contains(w))) return (MatchLevel.Unsure, 4);
        }
        return (MatchLevel.None, distance);
    }

    /// <summary>
    /// Splits "Bolgheri (Toskana)", "Bolgheri, Toskana" or "Bolgheri - Toskana" into the (sub)region and the
    /// parent hint. Texts without such an addition, or with an addition that does not look like a place name
    /// ("Rosso (trocken)", "Barolo DOCG"), stay unsplit.
    /// </summary>
    public static (string Name, string? Parent) Split(string text)
    {
        var trimmed = text.Trim();
        var match = SplitPattern().Match(trimmed);
        if (!match.Success) return (trimmed, null);

        var name = match.Groups["name"].Value.Trim();
        var parent = (match.Groups["paren"].Success ? match.Groups["paren"].Value : match.Groups["rest"].Value).Trim();
        return name.Length > 0 && LooksLikePlace(parent) ? (name, parent) : (trimmed, null);
    }

    private static bool LooksLikePlace(string text) =>
        text.Length >= 3 && char.IsUpper(text[0]) && !text.Any(char.IsDigit);

    [GeneratedRegex(@"^(?<name>[^(,]+?)\s*(?:\((?<paren>[^)]+)\)|[,–—]\s*(?<rest>.+)|\s-\s(?<rest>.+))$")]
    private static partial Regex SplitPattern();

    private static int Levenshtein(string a, string b)
    {
        if (a.Length == 0) return b.Length;
        if (b.Length == 0) return a.Length;
        var previous = new int[b.Length + 1];
        var current = new int[b.Length + 1];
        for (var j = 0; j <= b.Length; j++) previous[j] = j;
        for (var i = 1; i <= a.Length; i++)
        {
            current[0] = i;
            for (var j = 1; j <= b.Length; j++)
            {
                var cost = a[i - 1] == b[j - 1] ? 0 : 1;
                current[j] = Math.Min(Math.Min(current[j - 1] + 1, previous[j] + 1), previous[j - 1] + cost);
            }
            (previous, current) = (current, previous);
        }
        return previous[b.Length];
    }
}
