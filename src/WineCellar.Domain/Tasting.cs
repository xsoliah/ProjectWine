namespace WineCellar.Domain;

/// <summary>
/// A wine tasted at a tasting (the "Verkostungsbuch"). Independent of the cellar and the archive:
/// no bottle is involved, so nothing leaves any stock.
/// </summary>
public class Tasting
{
    public const int MaxTextLength = 200;
    public const int MaxNoteLength = 500;
    public const int MinVintage = 1800;

    /// <summary>Tolerance for clocks that differ slightly between device and server.</summary>
    public static readonly TimeSpan FutureTolerance = TimeSpan.FromMinutes(5);

    public Guid Id { get; set; } = Guid.NewGuid();
    public string OwnerId { get; set; } = string.Empty;

    /// <summary>The catalog wine this entry refers to (optional); the text fields keep a snapshot.</summary>
    public Guid? CatalogWineId { get; set; }

    public string? Producer { get; private set; }
    public string? Name { get; private set; }
    public int? Vintage { get; private set; }

    /// <summary>Alcohol by volume in percent (0 to 25, one decimal place).</summary>
    public decimal? AlcoholPercent { get; private set; }
    public WineType? Type { get; private set; }

    /// <summary>Same scale as the archive, see <see cref="RatingScale"/>.</summary>
    public double? Rating { get; private set; }
    public string? Note { get; private set; }

    /// <summary>When the wine was tasted (UTC).</summary>
    public DateTime TastedAt { get; private set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    /// <summary>Grape varieties in their order.</summary>
    public List<TastingGrape> Grapes { get; } = [];

    /// <summary>Validates and sets all editable fields; <paramref name="now"/> is the server time (UTC).</summary>
    public void Update(
        string? producer, string? name, int? vintage, decimal? alcoholPercent, WineType? type,
        double? rating, string? note, DateTime tastedAtUtc, DateTime now)
    {
        producer = Clean(producer);
        name = Clean(name);
        note = Clean(note);

        if (producer is null && name is null)
            throw new DomainException("Bitte Weingut oder Weinbezeichnung angeben.");
        if (producer?.Length > MaxTextLength || name?.Length > MaxTextLength)
            throw new DomainException($"Weingut und Bezeichnung dürfen höchstens {MaxTextLength} Zeichen lang sein.");
        if (note?.Length > MaxNoteLength)
            throw new DomainException($"Die Notiz darf höchstens {MaxNoteLength} Zeichen lang sein.");
        if (vintage is { } v && (v < MinVintage || v > now.Year))
            throw new DomainException($"Der Jahrgang muss zwischen {MinVintage} und {now.Year} liegen.");
        if (alcoholPercent is { } a)
        {
            if (a < 0m || a > 25m)
                throw new DomainException("Der Alkoholgehalt muss zwischen 0 und 25 % liegen.");
            alcoholPercent = Math.Round(a, 1, MidpointRounding.AwayFromZero);
        }
        if (type is { } t && !Enum.IsDefined(t))
            throw new DomainException("Ungültige Weinart.");
        RatingScale.EnsureValid(rating);
        if (tastedAtUtc > now + FutureTolerance)
            throw new DomainException("Der Zeitpunkt der Verkostung darf nicht in der Zukunft liegen.");

        Producer = producer;
        Name = name;
        Vintage = vintage;
        AlcoholPercent = alcoholPercent;
        Type = type;
        Rating = rating;
        Note = note;
        TastedAt = tastedAtUtc;
    }

    /// <summary>
    /// Replaces the grape varieties. Each variety at most once; shares 1-100 percent, together at most 100 (like a wine).
    /// Existing entries are updated in place so EF Core does not delete and re-insert the same key.
    /// </summary>
    public void SetGrapes(IReadOnlyList<GrapeShare> grapes)
    {
        if (grapes.Select(g => g.GrapeVarietyId).Distinct().Count() != grapes.Count)
            throw new DomainException("Eine Rebsorte darf pro Verkostung nur einmal vorkommen.");
        if (grapes.Any(g => g.Percent is < 1 or > 100))
            throw new DomainException("Der Anteil einer Rebsorte muss zwischen 1 und 100 Prozent liegen.");
        if (grapes.Sum(g => g.Percent ?? 0) > 100)
            throw new DomainException("Die Anteile der Rebsorten dürfen zusammen höchstens 100 % ergeben.");

        Grapes.RemoveAll(existing => grapes.All(g => g.GrapeVarietyId != existing.GrapeVarietyId));
        for (var i = 0; i < grapes.Count; i++)
        {
            var existing = Grapes.FirstOrDefault(g => g.GrapeVarietyId == grapes[i].GrapeVarietyId);
            if (existing is null)
                Grapes.Add(new TastingGrape { TastingId = Id, GrapeVarietyId = grapes[i].GrapeVarietyId, Position = i, Percent = grapes[i].Percent });
            else
            {
                existing.Position = i;
                existing.Percent = grapes[i].Percent;
            }
        }
        Grapes.Sort((a, b) => a.Position.CompareTo(b.Position));
    }

    private static string? Clean(string? value)
    {
        var trimmed = value?.Trim();
        return string.IsNullOrEmpty(trimmed) ? null : trimmed;
    }
}

/// <summary>One grape variety of a tasting, in a fixed order.</summary>
public class TastingGrape
{
    public Guid TastingId { get; set; }
    public Guid GrapeVarietyId { get; set; }
    public GrapeVariety GrapeVariety { get; set; } = null!;

    /// <summary>0-based order within the tasting.</summary>
    public int Position { get; set; }

    /// <summary>1 to 100, or null when unknown.</summary>
    public int? Percent { get; set; }
}
