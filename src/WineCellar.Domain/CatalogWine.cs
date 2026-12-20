namespace WineCellar.Domain;

/// <summary>
/// A wine of the shared catalog: one entry per producer, name, vintage and bottle size for all users.
/// It is the only source of the master data (origin, grapes, drinking window, labels, bottle shape);
/// the cellars of the users only refer to it (<see cref="Wine"/>).
/// </summary>
public class CatalogWine
{
    public Guid Id { get; set; } = Guid.NewGuid();

    /// <summary>Identity key (see <see cref="CatalogKey"/>), unique over the whole catalog.</summary>
    public string NormalizedKey { get; private set; } = string.Empty;

    public string? Barcode { get; set; }
    public string Name { get; private set; } = string.Empty;
    public string? Producer { get; private set; }
    public int? Vintage { get; private set; }
    public int BottleSizeMl { get; private set; } = 750;
    public WineType Type { get; set; } = WineType.Red;
    public Guid? CountryId { get; set; }
    public Country? Country { get; set; }
    public Guid? RegionId { get; set; }
    public Region? Region { get; set; }

    /// <summary>Chosen bottle form; null = automatic (see <see cref="BottleShape.ResolveForm"/>).</summary>
    public BottleForm? BottleForm { get; set; }

    public int? DrinkFrom { get; set; }
    public int? DrinkUntil { get; set; }

    /// <summary>Estimated optimal drinking year (peak of the drinking curve); set together with <see cref="DrinkSpread"/>.</summary>
    public int? DrinkPeak { get; set; }

    /// <summary>Standard deviation of the drinking curve in years (wider = tastes good for longer).</summary>
    public double? DrinkSpread { get; set; }

    /// <summary>Grape varieties in their order (see <see cref="SetGrapes"/>).</summary>
    public List<WineGrape> Grapes { get; } = [];

    /// <summary>Extracted label image (standard format); the best one submitted so far.</summary>
    public Guid? LabelImageId { get; set; }

    /// <summary>Suitability of the label image, 0..100 (see <see cref="LabelQuality"/>); null = not rated yet.</summary>
    public int? LabelScore { get; set; }

    /// <summary>Original photo the label was cut from; only used by the corner editor.</summary>
    public Guid? LabelSourceImageId { get; set; }

    /// <summary>Corners last used to cut the label (JSON of <see cref="LabelCorners"/>).</summary>
    public string? LabelCornersJson { get; set; }

    /// <summary>Bottle measurements (JSON of <see cref="BottleShape"/>): profile, label placement, outline.</summary>
    public string? BottleShapeJson { get; set; }

    /// <summary>Bottle cut out of the original photo (PNG with transparent background).</summary>
    public Guid? BottleImageId { get; set; }

    /// <summary>Photo of the back label.</summary>
    public Guid? BackImageId { get; set; }

    /// <summary>Suitability of the back image, 0..100; null = not rated yet.</summary>
    public int? BackScore { get; set; }

    /// <summary>Original photo the back label was cut from; null while the back image is still an unedited photo.</summary>
    public Guid? BackSourceImageId { get; set; }

    /// <summary>Corners last used to cut the back label (JSON of <see cref="LabelCorners"/>).</summary>
    public string? BackCornersJson { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public string? UpdatedBy { get; set; }
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    /// <summary>Two or more grape varieties make a cuvée; exactly one means single-varietal.</summary>
    public bool IsCuvee => Grapes.Count >= 2;

    /// <summary>Sets the identity (producer, name, vintage, bottle size) and recomputes <see cref="NormalizedKey"/>.</summary>
    public void SetIdentity(string? producer, string? name, int? vintage, int bottleSizeMl)
    {
        Producer = string.IsNullOrWhiteSpace(producer) ? null : producer.Trim();
        Name = name?.Trim() ?? string.Empty;
        Vintage = vintage;
        BottleSizeMl = bottleSizeMl;
        NormalizedKey = CatalogKey.Of(Producer, Name, Vintage, BottleSizeMl);
    }

    /// <summary>Only for the one-off migration: a unique placeholder until the merge computes the real key.</summary>
    /// <summary>Marks the wine for the one-off merge (unique placeholder key; see CatalogMerger).</summary>
    public void MarkForMerge() => NormalizedKey = CatalogKey.PlaceholderPrefix + Id.ToString("N");

    public bool HasPlaceholderKey => NormalizedKey.StartsWith(CatalogKey.PlaceholderPrefix, StringComparison.Ordinal);

    public void RecomputeKey() => NormalizedKey = CatalogKey.Of(Producer, Name, Vintage, BottleSizeMl);

    public void Touch(string userId, DateTime now)
    {
        UpdatedBy = userId;
        UpdatedAt = now;
    }

    /// <summary>
    /// Replaces the grape varieties. Each variety at most once; shares 1-100 percent, together at most 100.
    /// Existing entries are updated in place so EF Core does not delete and re-insert the same key.
    /// </summary>
    public void SetGrapes(IReadOnlyList<GrapeShare> grapes)
    {
        if (grapes.Select(g => g.GrapeVarietyId).Distinct().Count() != grapes.Count)
            throw new DomainException("Eine Rebsorte darf pro Wein nur einmal vorkommen.");
        if (grapes.Any(g => g.Percent is < 1 or > 100))
            throw new DomainException("Der Anteil einer Rebsorte muss zwischen 1 und 100 Prozent liegen.");
        if (grapes.Sum(g => g.Percent ?? 0) > 100)
            throw new DomainException("Die Anteile der Rebsorten dürfen zusammen höchstens 100 % ergeben.");

        Grapes.RemoveAll(existing => grapes.All(g => g.GrapeVarietyId != existing.GrapeVarietyId));
        for (var i = 0; i < grapes.Count; i++)
        {
            var entry = Grapes.FirstOrDefault(e => e.GrapeVarietyId == grapes[i].GrapeVarietyId);
            if (entry is null)
            {
                entry = new WineGrape { CatalogWineId = Id, GrapeVarietyId = grapes[i].GrapeVarietyId };
                Grapes.Add(entry);
            }
            entry.Position = i;
            entry.Percent = grapes[i].Percent;
        }
        Grapes.Sort((a, b) => a.Position.CompareTo(b.Position));
    }

    public void SetBottleForm(BottleForm? form)
    {
        if (form is { } f && !Enum.IsDefined(f)) throw new DomainException("Ungültige Flaschenform.");
        BottleForm = form;
    }

    public void EnsureValid(int currentYear)
    {
        if (string.IsNullOrWhiteSpace(Name)) throw new DomainException("Der Name des Weins darf nicht leer sein.");
        if (Name.Length > 200) throw new DomainException("Der Name des Weins darf höchstens 200 Zeichen lang sein.");
        if (Producer?.Length > 200) throw new DomainException("Das Weingut darf höchstens 200 Zeichen lang sein.");
        if (Vintage is { } v && (v < 1800 || v > currentYear + 1)) throw new DomainException($"Ungültiger Jahrgang: {v}.");
        if (BottleSizeMl is < 50 or > 30000) throw new DomainException("Ungültige Flaschengröße.");
        if (BottleForm is { } form && !Enum.IsDefined(form)) throw new DomainException("Ungültige Flaschenform.");
        if (DrinkFrom is { } from && DrinkUntil is { } until && until < from)
            throw new DomainException("Das Ende des Trinkfensters liegt vor dessen Beginn.");
        if ((DrinkPeak is null) != (DrinkSpread is null))
            throw new DomainException("Trinkzeitpunkt und Streuung müssen gemeinsam angegeben werden.");
        if (DrinkPeak is { } peak && (peak < 1800 || peak > currentYear + 100))
            throw new DomainException($"Ungültiger Trinkzeitpunkt: {peak}.");
        if (DrinkSpread is { } spread && (double.IsNaN(spread) || spread <= 0 || spread > 50))
            throw new DomainException("Die Streuung muss größer als 0 und höchstens 50 Jahre sein.");
    }
}

/// <summary>
/// Identity of a catalog wine: producer, name, vintage and bottle size, compared without case, accents,
/// punctuation and extra spaces ("Château Margaux" = "chateau margaux").
/// </summary>
public static class CatalogKey
{
    public const string PlaceholderPrefix = "~";
    public const int MaxLength = 450;

    public static string Of(string? producer, string? name, int? vintage, int bottleSizeMl)
    {
        var key = $"{OriginName.Fold(producer ?? string.Empty)}|{OriginName.Fold(name ?? string.Empty)}|{vintage?.ToString() ?? "-"}|{bottleSizeMl}";
        return key.Length <= MaxLength ? key : key[..MaxLength];
    }
}

/// <summary>Rules for the suitability score of a label image (0..100).</summary>
public static class LabelQuality
{
    public const int MinScore = 0;
    public const int MaxScore = 100;

    /// <summary>Images whose shorter side is below this many pixels are capped (too coarse for the detail view).</summary>
    public const int MinShortSide = 400;

    public const int LowResolutionCap = 30;

    /// <summary>Score of the labels shipped with the master data seed; any better user label replaces them.</summary>
    public const int SeedLabelScore = 40;

    public static int Clamp(int score) => Math.Clamp(score, MinScore, MaxScore);

    /// <summary>Applies the resolution floor to a model score.</summary>
    public static int Apply(int modelScore, int width, int height)
    {
        var score = Clamp(modelScore);
        return Math.Min(width, height) < MinShortSide ? Math.Min(score, LowResolutionCap) : score;
    }

    /// <summary>A new label replaces the current one only when it is strictly better (or there is none yet).</summary>
    public static bool Replaces(int? newScore, bool hasCurrent, int? currentScore) =>
        !hasCurrent || (newScore is { } n && (currentScore is not { } c || n > c));
}
