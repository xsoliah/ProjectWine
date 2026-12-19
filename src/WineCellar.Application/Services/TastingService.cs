using Microsoft.EntityFrameworkCore;
using WineCellar.Application.Capture;
using WineCellar.Domain;

namespace WineCellar.Application.Services;

/// <summary>The tasting book of the current user: entries, typo-tolerant suggestions and taking over photo drafts.</summary>
public class TastingService(
    IAppDbContext db,
    ICurrentUser user,
    ImageService images,
    CaptureService captures,
    IWineResearchAgent agent,
    TimeProvider time,
    FeedPublisher feed)
{
    public async Task<IReadOnlyList<TastingDto>> ListAsync(CancellationToken ct = default)
    {
        var tastings = await db.Tastings.AsNoTracking()
            .Where(t => t.OwnerId == user.UserId)
            .ToListAsync(ct);
        // Bottles drunk from the cellar count as tastings too (read-only, derived from the archive); never the other way round.
        var drunk = await db.ConsumptionRecords.AsNoTracking()
            .Include(r => r.Wine).ThenInclude(w => w.Catalog).ThenInclude(c => c.Grapes).ThenInclude(g => g.GrapeVariety)
            .Where(r => r.OwnerId == user.UserId && r.Kind == ConsumptionKind.Drunk)
            .ToListAsync(ct);
        return tastings.Select(ToDto).Concat(drunk.Select(ToCellarDto))
            .OrderByDescending(t => t.TastedAt).ThenByDescending(t => t.CreatedAt).ToList();
    }

    public async Task<TastingDto> GetAsync(Guid id, CancellationToken ct = default) => ToDto(await FindAsync(id, ct));

    public async Task<TastingDto> CreateAsync(SaveTastingRequest request, CancellationToken ct = default)
    {
        var now = time.GetUtcNow().UtcDateTime;
        var tasting = new Tasting { OwnerId = user.UserId, CreatedAt = now };
        await ApplyAsync(tasting, request, now, ct);
        db.Tastings.Add(tasting);
        feed.RecordTasting(tasting);

        if (request.FromCaptureId is { } captureId) await TakeOverDraftAsync(captureId, ct);

        await db.SaveChangesAsync(ct);
        return ToDto(tasting);
    }

    public async Task<TastingDto> UpdateAsync(Guid id, SaveTastingRequest request, CancellationToken ct = default)
    {
        var tasting = await FindAsync(id, ct);
        await ApplyAsync(tasting, request, time.GetUtcNow().UtcDateTime, ct);
        await feed.SyncTastingAsync(tasting, ct);
        await db.SaveChangesAsync(ct);
        return ToDto(tasting);
    }

    public async Task DeleteAsync(Guid id, CancellationToken ct = default)
    {
        var tasting = await FindAsync(id, ct);
        db.Tastings.Remove(tasting);
        await feed.RemoveForTastingAsync(tasting.Id, ct);
        await db.SaveChangesAsync(ct);
    }

    /// <summary>Known wines (own tastings, cellar and archive) that match the typed text, best first.</summary>
    public async Task<IReadOnlyList<TastingSuggestionDto>> SuggestAsync(string? query, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(query)) return [];

        var wines = await db.Wines.AsNoTracking()
            .Where(w => w.OwnerId == user.UserId)
            .Select(w => new
            {
                w.CatalogWineId, w.Catalog.LabelImageId,
                w.Catalog.Producer, w.Catalog.Name, w.Catalog.Vintage, w.Catalog.Type, w.Quantity, w.CreatedAt,
                Grapes = w.Catalog.Grapes.OrderBy(g => g.Position).Select(g => new TastingGrapeDto(g.GrapeVarietyId, g.GrapeVariety.Name, g.Percent)).ToList()
            })
            .ToListAsync(ct);
        var tastings = await db.Tastings.AsNoTracking()
            .Where(t => t.OwnerId == user.UserId)
            .ToListAsync(ct);

        // The shared catalog: every wine any user has entered.
        var catalog = await db.CatalogWines.AsNoTracking()
            .Select(c => new
            {
                c.Id, c.LabelImageId, c.Producer, c.Name, c.Vintage, c.Type, c.UpdatedAt,
                Grapes = c.Grapes.OrderBy(g => g.Position).Select(g => new TastingGrapeDto(g.GrapeVarietyId, g.GrapeVariety.Name, g.Percent)).ToList()
            })
            .ToListAsync(ct);

        var candidates = wines
            .Select(w => new WineCandidate(w.Producer, w.Name, w.Vintage, null, w.Type, w.Grapes,
                w.Quantity > 0 ? TastingSuggestionSource.Cellar : TastingSuggestionSource.Archive, w.CreatedAt, w.CatalogWineId, w.LabelImageId))
            .Concat(tastings.Select(t => new WineCandidate(t.Producer, t.Name, t.Vintage, t.AlcoholPercent, t.Type,
                ToGrapes(t), TastingSuggestionSource.Tasting, t.TastedAt, t.CatalogWineId)))
            .Concat(catalog.Select(c => new WineCandidate(c.Producer, c.Name, c.Vintage, null, c.Type, c.Grapes,
                TastingSuggestionSource.Catalog, c.UpdatedAt, c.Id, c.LabelImageId)));

        return FuzzyWineMatcher.Search(query, candidates);
    }

    public const int MaxLookupLength = 200;

    /// <summary>
    /// "Search with AI": identifies the wine behind the typed (possibly misspelled) text on the web. Costs one research
    /// of the daily limit, like a photo; nothing is saved.
    /// </summary>
    public async Task<TastingLookupDto> LookupAsync(string? text, CancellationToken ct = default)
    {
        text = text?.Trim();
        if (string.IsNullOrEmpty(text) || text.Length < 3)
            throw new DomainException("Bitte mindestens drei Zeichen zum Suchen eingeben.");
        if (text.Length > MaxLookupLength)
            throw new DomainException($"Der Suchtext darf höchstens {MaxLookupLength} Zeichen lang sein.");

        captures.EnsureEnabled();
        await captures.EnsureQuotaAvailableAsync(ct);

        WineResearchResult result;
        try
        {
            result = await agent.ResearchAsync([], text, null, ct, lookupOnly: true);
        }
        catch (WineResearchException ex)
        {
            throw new ServiceUnavailableException(ex.Message);
        }

        // The research ran, so it counts, even when it found nothing.
        await captures.ConsumeQuotaAndSaveAsync(ct);

        var clean = CaptureProcessor.Sanitize(result, time.GetUtcNow().Year);
        if (!clean.IsWineLabel || (clean.Name is null && clean.Producer is null))
            throw new DomainException("Dazu konnte kein passender Wein gefunden werden.");

        return new TastingLookupDto(
            clean.Producer?.Value,
            clean.Name?.Value,
            clean.Vintage?.Value,
            clean.AlcoholPercent is { } a ? (decimal)a.Value : null,
            clean.Type?.Value,
            clean.Grapes.Select(g => new TastingLookupGrape(g.Name, g.Percent)).ToList(),
            clean.Summary);
    }

    private async Task ApplyAsync(Tasting tasting, SaveTastingRequest request, DateTime now, CancellationToken ct)
    {
        tasting.Update(
            request.Producer, request.Name, request.Vintage, request.AlcoholPercent, request.Type,
            request.Rating, request.Note, ToUtc(request.TastedAt ?? now), now);

        var requested = request.Grapes ?? [];
        var ids = requested.Select(g => g.GrapeId).Distinct().ToList();
        var own = await db.GrapeVarieties
            .Where(g => ids.Contains(g.Id))
            .ToDictionaryAsync(g => g.Id, ct);
        if (own.Count != ids.Count) throw new NotFoundException("Rebsorte nicht gefunden.");

        tasting.SetGrapes(requested.Select(g => new GrapeShare(g.GrapeId, g.Percent)).ToList());

        // Optional link to the shared catalog wine (its label is shown with the entry).
        if (request.CatalogWineId is { } catalogId && !await db.CatalogWines.AnyAsync(c => c.Id == catalogId, ct))
            throw new NotFoundException("Katalogwein nicht gefunden.");
        tasting.CatalogWineId = request.CatalogWineId;
        foreach (var entry in tasting.Grapes) entry.GrapeVariety = own[entry.GrapeVarietyId];
    }

    /// <summary>The photo draft becomes this tasting: the draft and its photos are removed (saved with the caller).</summary>
    private async Task TakeOverDraftAsync(Guid captureId, CancellationToken ct)
    {
        var draft = await db.CaptureDrafts.FirstOrDefaultAsync(d => d.Id == captureId && d.OwnerId == user.UserId, ct)
            ?? throw new NotFoundException("Entwurf nicht gefunden.");
        if (draft.Target != CaptureTarget.Tasting)
            throw new ConflictException(draft.Target == CaptureTarget.Cellar ? "Dieser Entwurf ist für den Keller bestimmt, nicht für eine Verkostung." : "Dieser Entwurf ist für die Merkliste bestimmt, nicht für eine Verkostung.");
        if (draft.Status != CaptureStatus.Ready)
            throw new ConflictException("Nur fertig recherchierte Entwürfe können übernommen werden.");

        await images.RemoveAsync([draft.FrontImageId, draft.BackImageId, draft.LabelPreviewImageId, draft.BottleImageId], ct);
        db.CaptureDrafts.Remove(draft);
    }

    private async Task<Tasting> FindAsync(Guid id, CancellationToken ct) =>
        await db.Tastings.FirstOrDefaultAsync(t => t.Id == id && t.OwnerId == user.UserId, ct)
        ?? throw new NotFoundException("Verkostung nicht gefunden.");

    private static DateTime ToUtc(DateTime value) => value.Kind switch
    {
        DateTimeKind.Utc => value,
        DateTimeKind.Local => value.ToUniversalTime(),
        _ => DateTime.SpecifyKind(value, DateTimeKind.Utc)
    };

    private static IReadOnlyList<TastingGrapeDto> ToGrapes(Tasting t) =>
        t.Grapes.OrderBy(g => g.Position).Select(g => new TastingGrapeDto(g.GrapeVarietyId, g.GrapeVariety.Name, g.Percent)).ToList();

    /// <summary>A bottle drunk from the cellar as tasting book entry; dated at noon UTC so the local day stays the same.</summary>
    private static TastingDto ToCellarDto(ConsumptionRecord r)
    {
        var c = r.Wine.Catalog;
        var grapes = c.Grapes.OrderBy(g => g.Position)
            .Select(g => new TastingGrapeDto(g.GrapeVarietyId, g.GrapeVariety.Name, g.Percent)).ToList();
        var tastedAt = DateTime.SpecifyKind(r.Date.ToDateTime(new TimeOnly(12, 0)), DateTimeKind.Utc);
        return new TastingDto(
            r.Id, c.Producer, c.Name, c.Vintage, AlcoholPercent: null, c.Type, grapes, r.Rating, r.TastingNote,
            tastedAt, tastedAt, c.Id, c.LabelImageId, TastingEntrySource.Cellar, r.Id);
    }

    private TastingDto ToDto(Tasting t) => new(
        t.Id, t.Producer, t.Name, t.Vintage, t.AlcoholPercent, t.Type, ToGrapes(t), t.Rating, t.Note,
        DateTime.SpecifyKind(t.TastedAt, DateTimeKind.Utc), DateTime.SpecifyKind(t.CreatedAt, DateTimeKind.Utc),
        t.CatalogWineId,
        t.CatalogWineId is { } id ? db.CatalogWines.AsNoTracking().Where(c => c.Id == id).Select(c => c.LabelImageId).FirstOrDefault() : null);
}
