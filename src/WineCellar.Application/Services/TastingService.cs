using Microsoft.EntityFrameworkCore;
using WineCellar.Domain;

namespace WineCellar.Application.Services;

/// <summary>The tasting book of the current user: entries, typo-tolerant suggestions and taking over photo drafts.</summary>
public class TastingService(IAppDbContext db, ICurrentUser user, ImageService images, TimeProvider time)
{
    public async Task<IReadOnlyList<TastingDto>> ListAsync(CancellationToken ct = default)
    {
        var tastings = await db.Tastings.AsNoTracking()
            .Where(t => t.OwnerId == user.UserId)
            .ToListAsync(ct);
        return tastings.OrderByDescending(t => t.TastedAt).ThenByDescending(t => t.CreatedAt).Select(ToDto).ToList();
    }

    public async Task<TastingDto> GetAsync(Guid id, CancellationToken ct = default) => ToDto(await FindAsync(id, ct));

    public async Task<TastingDto> CreateAsync(SaveTastingRequest request, CancellationToken ct = default)
    {
        var now = time.GetUtcNow().UtcDateTime;
        var tasting = new Tasting { OwnerId = user.UserId, CreatedAt = now };
        await ApplyAsync(tasting, request, now, ct);
        db.Tastings.Add(tasting);

        if (request.FromCaptureId is { } captureId) await TakeOverDraftAsync(captureId, ct);

        await db.SaveChangesAsync(ct);
        return ToDto(tasting);
    }

    public async Task<TastingDto> UpdateAsync(Guid id, SaveTastingRequest request, CancellationToken ct = default)
    {
        var tasting = await FindAsync(id, ct);
        await ApplyAsync(tasting, request, time.GetUtcNow().UtcDateTime, ct);
        await db.SaveChangesAsync(ct);
        return ToDto(tasting);
    }

    public async Task DeleteAsync(Guid id, CancellationToken ct = default)
    {
        var tasting = await FindAsync(id, ct);
        db.Tastings.Remove(tasting);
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
                w.Producer, w.Name, w.Vintage, w.Type, w.Quantity, w.CreatedAt,
                Grapes = w.Grapes.OrderBy(g => g.Position).Select(g => new TastingGrapeDto(g.GrapeVarietyId, g.GrapeVariety.Name)).ToList()
            })
            .ToListAsync(ct);
        var tastings = await db.Tastings.AsNoTracking()
            .Where(t => t.OwnerId == user.UserId)
            .ToListAsync(ct);

        var candidates = wines
            .Select(w => new WineCandidate(w.Producer, w.Name, w.Vintage, null, w.Type, w.Grapes,
                w.Quantity > 0 ? TastingSuggestionSource.Cellar : TastingSuggestionSource.Archive, w.CreatedAt))
            .Concat(tastings.Select(t => new WineCandidate(t.Producer, t.Name, t.Vintage, t.AlcoholPercent, t.Type,
                ToGrapes(t), TastingSuggestionSource.Tasting, t.TastedAt)));

        return FuzzyWineMatcher.Search(query, candidates);
    }

    private async Task ApplyAsync(Tasting tasting, SaveTastingRequest request, DateTime now, CancellationToken ct)
    {
        tasting.Update(
            request.Producer, request.Name, request.Vintage, request.AlcoholPercent, request.Type,
            request.Rating, request.Note, ToUtc(request.TastedAt ?? now), now);

        var ids = request.GrapeIds ?? [];
        var own = await db.GrapeVarieties
            .Where(g => g.OwnerId == user.UserId && ids.Contains(g.Id))
            .ToDictionaryAsync(g => g.Id, ct);
        if (own.Count != ids.Distinct().Count()) throw new NotFoundException("Rebsorte nicht gefunden.");

        tasting.SetGrapes(ids);
        foreach (var entry in tasting.Grapes) entry.GrapeVariety = own[entry.GrapeVarietyId];
    }

    /// <summary>The photo draft becomes this tasting: the draft and its photos are removed (saved with the caller).</summary>
    private async Task TakeOverDraftAsync(Guid captureId, CancellationToken ct)
    {
        var draft = await db.CaptureDrafts.FirstOrDefaultAsync(d => d.Id == captureId && d.OwnerId == user.UserId, ct)
            ?? throw new NotFoundException("Entwurf nicht gefunden.");
        if (draft.Target != CaptureTarget.Tasting)
            throw new ConflictException("Dieser Entwurf ist für den Keller bestimmt, nicht für eine Verkostung.");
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
        t.Grapes.OrderBy(g => g.Position).Select(g => new TastingGrapeDto(g.GrapeVarietyId, g.GrapeVariety.Name)).ToList();

    private static TastingDto ToDto(Tasting t) => new(
        t.Id, t.Producer, t.Name, t.Vintage, t.AlcoholPercent, t.Type, ToGrapes(t), t.Rating, t.Note,
        DateTime.SpecifyKind(t.TastedAt, DateTimeKind.Utc), DateTime.SpecifyKind(t.CreatedAt, DateTimeKind.Utc));
}
