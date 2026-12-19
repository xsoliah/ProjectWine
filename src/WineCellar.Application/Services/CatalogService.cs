using Microsoft.EntityFrameworkCore;
using WineCellar.Domain;

namespace WineCellar.Application.Services;

/// <summary>
/// The shared wine catalog: visible to every signed-in user. Search by text (typo tolerant), barcode or the data read
/// from a label photo, and taking a catalog wine over into the own cellar.
/// </summary>
public class CatalogService(IAppDbContext db, ICurrentUser user, TimeProvider time, FeedPublisher feed)
{
    public const int MaxResults = 10;

    /// <summary>Text and/or barcode search; own cellar entries come first at the same similarity.</summary>
    public async Task<IReadOnlyList<CatalogWineDto>> SearchAsync(string? text, string? barcode, CancellationToken ct = default)
    {
        var code = BarcodeNormalizer.TryNormalize(barcode);
        if (code is not null)
        {
            var byCode = await FindByBarcodeAsync(code, ct);
            if (byCode.Count > 0 || string.IsNullOrWhiteSpace(text)) return byCode;
        }

        var tokens = FuzzyWineMatcher.Tokenize(text);
        if (tokens.Count == 0) return [];

        var candidates = await db.CatalogWines.AsNoTracking()
            .Select(c => new { c.Id, c.Producer, c.Name, c.Vintage })
            .ToListAsync(ct);
        var scored = candidates
            .Select(c => (c.Id, Score: FuzzyWineMatcher.Score(tokens, FuzzyWineMatcher.Tokenize($"{c.Producer} {c.Name} {c.Vintage}"))))
            .Where(x => x.Score >= FuzzyWineMatcher.MinScore)
            .OrderByDescending(x => x.Score)
            .Take(MaxResults * 2)
            .ToList();
        return await ToDtosAsync(scored, ct);
    }

    /// <summary>Catalog wines with this barcode (several vintages may share one), newest vintage first.</summary>
    public async Task<IReadOnlyList<CatalogWineDto>> FindByBarcodeAsync(string code, CancellationToken ct = default)
    {
        var ids = await db.CatalogWines.AsNoTracking()
            .Where(c => c.Barcode == code)
            .OrderByDescending(c => c.Vintage)
            .Select(c => c.Id)
            .Take(MaxResults)
            .ToListAsync(ct);
        return await ToDtosAsync(ids.Select((id, i) => (id, 1.0 - i * 0.001)).ToList(), ct);
    }

    /// <summary>
    /// Matches the data read from a label: exact identity first, then barcode, then the typo-tolerant text search.
    /// Returns null when nothing is similar enough.
    /// </summary>
    public async Task<CatalogWineDto?> MatchAsync(string? producer, string? name, int? vintage, int bottleSizeMl, string? barcode, CancellationToken ct = default)
    {
        if (!string.IsNullOrWhiteSpace(name))
        {
            var key = CatalogKey.Of(producer, name, vintage, bottleSizeMl);
            var exact = await db.CatalogWines.AsNoTracking().Where(c => c.NormalizedKey == key).Select(c => c.Id).FirstOrDefaultAsync(ct);
            if (exact != Guid.Empty) return (await ToDtosAsync([(exact, 1.0)], ct)).FirstOrDefault();
        }
        if (BarcodeNormalizer.TryNormalize(barcode) is { } code)
        {
            var byCode = await FindByBarcodeAsync(code, ct);
            var sameVintage = byCode.FirstOrDefault(c => vintage is null || c.Vintage == vintage);
            if (sameVintage is not null) return sameVintage;
        }
        if (string.IsNullOrWhiteSpace(name) && string.IsNullOrWhiteSpace(producer)) return null;

        var hits = await SearchAsync($"{producer} {name} {vintage}", null, ct);
        return hits.FirstOrDefault(h => h.Score >= StrongMatch && (vintage is null || h.Vintage == vintage));
    }

    /// <summary>Similarity from which a text hit counts as "this wine is already in the catalog".</summary>
    public const double StrongMatch = 0.85;

    public async Task<CatalogWineDto> GetAsync(Guid id, CancellationToken ct = default) =>
        (await ToDtosAsync([(id, 1.0)], ct)).FirstOrDefault() ?? throw new NotFoundException("Wein nicht im Katalog gefunden.");

    /// <summary>Takes a catalog wine into the own cellar; adds the bottles when it is already there.</summary>
    public async Task<WineDto> AddToCellarAsync(Guid catalogWineId, AddToCellarRequest request, CancellationToken ct = default)
    {
        if (request.Quantity <= 0) throw new DomainException("Die Anzahl muss größer als 0 sein.");
        var entry = await db.CatalogWines.FirstOrDefaultAsync(c => c.Id == catalogWineId, ct)
                    ?? throw new NotFoundException("Wein nicht im Katalog gefunden.");

        var wine = await db.Wines.Include(w => w.Slots).ThenInclude(s => s.Rack)
            .FirstOrDefaultAsync(w => w.OwnerId == user.UserId && w.CatalogWineId == entry.Id, ct);
        if (wine is null)
        {
            wine = new Wine
            {
                OwnerId = user.UserId, CatalogWineId = entry.Id, Catalog = entry,
                PurchasePrice = request.PurchasePrice, Notes = Mapping.Clean(request.Notes),
                CreatedAt = time.GetUtcNow().UtcDateTime,
            };
            wine.EnsureValid();
            db.Wines.Add(wine);
        }
        wine.AddBottles(request.Quantity);
        feed.RecordStored(wine, request.Quantity);
        await db.SaveChangesAsync(ct);
        return wine.ToDto();
    }

    /// <summary>
    /// Refuses an identity change (producer, name, vintage, bottle size) that would make the catalog wine equal to
    /// another one.
    /// </summary>
    public async Task EnsureIdentityFreeAsync(CatalogWine wine, string? producer, string? name, int? vintage, int bottleSizeMl, CancellationToken ct)
    {
        var key = CatalogKey.Of(producer, name, vintage, bottleSizeMl);
        if (key == wine.NormalizedKey) return;
        if (await db.CatalogWines.AnyAsync(c => c.NormalizedKey == key && c.Id != wine.Id, ct))
            throw new ConflictException(
                "Diesen Wein gibt es im Katalog bereits (gleiches Weingut, gleiche Bezeichnung, gleicher Jahrgang und gleiche Flaschengröße).");
    }

    internal async Task<IReadOnlyList<CatalogWineDto>> ToDtosAsync(IReadOnlyList<(Guid Id, double Score)> hits, CancellationToken ct)
    {
        if (hits.Count == 0) return [];
        var ids = hits.Select(h => h.Id).ToList();
        var wines = await db.CatalogWines.AsNoTracking().Where(c => ids.Contains(c.Id)).ToListAsync(ct);
        var own = await db.Wines.AsNoTracking()
            .Where(w => w.OwnerId == user.UserId && ids.Contains(w.CatalogWineId))
            .ToDictionaryAsync(w => w.CatalogWineId, ct);
        var score = hits.ToDictionary(h => h.Id, h => h.Score);
        return wines
            .Select(c => c.ToDto(own.GetValueOrDefault(c.Id), Math.Round(score[c.Id], 3)))
            .OrderByDescending(d => d.Score)
            .ThenByDescending(d => d.OwnWineId is not null)
            .ThenBy(d => d.Name, StringComparer.CurrentCultureIgnoreCase)
            .ThenByDescending(d => d.Vintage)
            .Take(MaxResults)
            .ToList();
    }
}
