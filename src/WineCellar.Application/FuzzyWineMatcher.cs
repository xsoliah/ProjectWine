using System.Globalization;
using System.Text;
using WineCellar.Domain;

namespace WineCellar.Application;

/// <summary>A known wine from one of the user's sources, as a candidate for the tasting search.</summary>
public sealed record WineCandidate(
    string? Producer,
    string? Name,
    int? Vintage,
    decimal? AlcoholPercent,
    WineType? Type,
    IReadOnlyList<TastingGrapeDto> Grapes,
    TastingSuggestionSource Source,
    DateTime Recency,
    Guid? CatalogWineId = null,
    Guid? LabelImageId = null);

/// <summary>
/// Typo-tolerant search over producer and wine name: ignores case, accents and word order, matches word
/// beginnings and allows small spelling errors. Pure logic, no database.
/// </summary>
public static class FuzzyWineMatcher
{
    public const int MaxResults = 8;
    public const double MinScore = 0.6;

    /// <summary>Words that say little about which wine is meant; they count less.</summary>
    private static readonly HashSet<string> Fillers = new(StringComparer.Ordinal)
    {
        "weingut", "weinbau", "weinkellerei", "kellerei", "domaine", "chateau", "cantina", "bodega", "bodegas",
        "azienda", "agricola", "winery", "vineyards", "estate", "von", "de", "di", "del", "della", "du", "des",
        "der", "die", "das", "the", "la", "le", "les", "el", "und", "et", "and"
    };

    private const double FillerWeight = 0.3;

    public static IReadOnlyList<TastingSuggestionDto> Search(string? query, IEnumerable<WineCandidate> candidates)
    {
        var tokens = Tokenize(query);
        if (tokens.Count == 0) return [];

        var scored = new List<(WineCandidate Candidate, double Score)>();
        foreach (var candidate in candidates)
        {
            var score = Score(tokens, Tokenize($"{candidate.Producer} {candidate.Name} {candidate.Vintage}"));
            if (score >= MinScore) scored.Add((candidate, score));
        }

        return scored
            .GroupBy(s => Key(s.Candidate))
            .Select(group => Merge(group.ToList()))
            .OrderByDescending(s => s.Score)
            .ThenBy(s => s.Source)
            .Take(MaxResults)
            .ToList();
    }

    /// <summary>Lower case, accents removed (ü → u, ß → ss), punctuation dropped, split into words.</summary>
    public static IReadOnlyList<string> Tokenize(string? text)
    {
        if (string.IsNullOrWhiteSpace(text)) return [];
        var decomposed = text.ToLowerInvariant().Replace("ß", "ss").Normalize(NormalizationForm.FormD);
        var sb = new StringBuilder(decomposed.Length);
        foreach (var c in decomposed)
        {
            if (CharUnicodeInfo.GetUnicodeCategory(c) == UnicodeCategory.NonSpacingMark) continue;
            sb.Append(char.IsLetterOrDigit(c) ? c : ' ');
        }
        return sb.ToString().Split(' ', StringSplitOptions.RemoveEmptyEntries);
    }

    /// <summary>0..1: weighted average of how well each typed word matches some word of the wine.</summary>
    public static double Score(IReadOnlyList<string> query, IReadOnlyList<string> target)
    {
        if (target.Count == 0) return 0;
        double sum = 0, weights = 0;
        foreach (var q in query)
        {
            var weight = Fillers.Contains(q) ? FillerWeight : 1.0;
            var best = target.Max(t => WordScore(q, t));
            sum += weight * best;
            weights += weight;
        }
        var score = sum / weights;
        // Prefer wines that are not much longer than what was typed.
        var extra = Math.Max(0, target.Count - query.Count);
        return Math.Max(0, score - 0.01 * extra);
    }

    private static double WordScore(string q, string t)
    {
        if (q == t) return 1.0;
        if (q.Length >= 2 && t.StartsWith(q, StringComparison.Ordinal)) return 0.9;

        var allowed = Allowed(q.Length);
        if (allowed == 0) return 0;

        var d = Distance(q, t, allowed);
        if (d <= allowed) return 0.85 - 0.1 * d;

        // Typo in a word that is still being typed: compare with the beginning of the word.
        if (t.Length > q.Length)
        {
            var dp = Distance(q, t[..q.Length], allowed);
            if (dp <= allowed) return 0.8 - 0.1 * dp;
        }
        return 0;
    }

    private static int Allowed(int length) => length <= 3 ? 0 : length <= 6 ? 1 : 2;

    /// <summary>Levenshtein distance; stops early and returns <c>max + 1</c> once it is clearly larger than <paramref name="max"/>.</summary>
    public static int Distance(string a, string b, int max)
    {
        if (Math.Abs(a.Length - b.Length) > max) return max + 1;
        var previous = new int[b.Length + 1];
        var current = new int[b.Length + 1];
        for (var j = 0; j <= b.Length; j++) previous[j] = j;
        for (var i = 1; i <= a.Length; i++)
        {
            current[0] = i;
            var rowMin = current[0];
            for (var j = 1; j <= b.Length; j++)
            {
                var cost = a[i - 1] == b[j - 1] ? 0 : 1;
                current[j] = Math.Min(Math.Min(current[j - 1] + 1, previous[j] + 1), previous[j - 1] + cost);
                rowMin = Math.Min(rowMin, current[j]);
            }
            if (rowMin > max) return max + 1;
            (previous, current) = (current, previous);
        }
        return previous[b.Length];
    }

    private static string Key(WineCandidate c) =>
        $"{string.Join(' ', Tokenize(c.Producer))}|{string.Join(' ', Tokenize(c.Name))}|{c.Vintage}";

    /// <summary>One suggestion per wine: the best source wins (tasting, cellar, archive); gaps are filled from the others.</summary>
    private static TastingSuggestionDto Merge(List<(WineCandidate Candidate, double Score)> group)
    {
        var ordered = group
            .OrderBy(g => g.Candidate.Source)
            .ThenByDescending(g => g.Candidate.Recency)
            .Select(g => g.Candidate)
            .ToList();
        var first = ordered[0];
        return new TastingSuggestionDto(
            first.Producer,
            first.Name,
            first.Vintage,
            ordered.Select(c => c.AlcoholPercent).FirstOrDefault(a => a is not null),
            ordered.Select(c => c.Type).FirstOrDefault(t => t is not null),
            ordered.Select(c => c.Grapes).FirstOrDefault(g => g.Count > 0) ?? [],
            first.Source,
            Math.Round(group.Max(g => g.Score), 3),
            ordered.Select(c => c.CatalogWineId).FirstOrDefault(i => i is not null),
            ordered.Select(c => c.LabelImageId).FirstOrDefault(i => i is not null));
    }
}
