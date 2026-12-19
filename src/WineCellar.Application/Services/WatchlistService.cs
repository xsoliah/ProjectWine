using Microsoft.EntityFrameworkCore;
using WineCellar.Domain;

namespace WineCellar.Application.Services;

/// <summary>The watchlist ("Merkliste") of the current user: catalog wines to remember, private to the user.</summary>
public class WatchlistService(
    IAppDbContext db,
    ICurrentUser user,
    ImageService images,
    WineService wines,
    CatalogService catalog,
    TimeProvider time)
{
    /// <summary>Newest first.</summary>
    public async Task<IReadOnlyList<WatchlistEntryDto>> ListAsync(CancellationToken ct = default)
    {
        var entries = await db.WatchlistEntries.AsNoTracking()
            .Where(e => e.OwnerId == user.UserId)
            .OrderByDescending(e => e.CreatedAt)
            .ToListAsync(ct);
        var wineDtos = (await catalog.ToDtosAsync(entries.Select(e => (e.CatalogWineId, 1.0)).ToList(), ct))
            .ToDictionary(w => w.Id);
        return entries.Where(e => wineDtos.ContainsKey(e.CatalogWineId))
            .Select(e => new WatchlistEntryDto(e.Id, wineDtos[e.CatalogWineId], e.Note, e.CreatedAt))
            .ToList();
    }

    public async Task<WatchlistEntryDto> AddAsync(AddToWatchlistRequest request, CancellationToken ct = default)
    {
        if ((request.CatalogWineId is null) == (request.Wine is null))
            throw new DomainException("Bitte entweder einen Wein aus dem Katalog oder die Angaben zu einem neuen Wein senden.");

        CaptureDraft? draft = null;
        if (request.FromCaptureId is { } captureId)
        {
            draft = await db.CaptureDrafts.FirstOrDefaultAsync(d => d.Id == captureId && d.OwnerId == user.UserId, ct)
                    ?? throw new NotFoundException("Entwurf nicht gefunden.");
            if (draft.Target != CaptureTarget.Watchlist)
                throw new ConflictException("Dieser Entwurf ist nicht für die Merkliste bestimmt.");
            if (draft.Status != CaptureStatus.Ready)
                throw new ConflictException("Nur fertig recherchierte Entwürfe können übernommen werden.");
        }

        CatalogWine entry;
        if (request.CatalogWineId is { } id)
            entry = await db.CatalogWines.FirstOrDefaultAsync(c => c.Id == id, ct)
                    ?? throw new NotFoundException("Wein nicht im Katalog gefunden.");
        else
            entry = await wines.EnsureCatalogWineAsync(request.Wine!, ct);

        if (await db.WatchlistEntries.AnyAsync(e => e.OwnerId == user.UserId && e.CatalogWineId == entry.Id, ct))
            throw new ConflictException("Dieser Wein steht schon auf deiner Merkliste.");

        var item = new WatchlistEntry
        {
            OwnerId = user.UserId, CatalogWineId = entry.Id, Catalog = entry, CreatedAt = time.GetUtcNow().UtcDateTime,
        };
        item.SetNote(request.Note);
        db.WatchlistEntries.Add(item);

        if (draft is not null) await TakeOverDraftAsync(draft, entry, ct);

        await db.SaveChangesAsync(ct);
        return await GetAsync(item.Id, ct);
    }

    public async Task<WatchlistEntryDto> UpdateNoteAsync(Guid id, UpdateWatchlistNoteRequest request, CancellationToken ct = default)
    {
        var item = await FindAsync(id, ct);
        item.SetNote(request.Note);
        await db.SaveChangesAsync(ct);
        return await GetAsync(id, ct);
    }

    /// <summary>Removes the entry; the catalog wine stays.</summary>
    public async Task RemoveAsync(Guid id, CancellationToken ct = default)
    {
        db.WatchlistEntries.Remove(await FindAsync(id, ct));
        await db.SaveChangesAsync(ct);
    }

    private async Task<WatchlistEntryDto> GetAsync(Guid id, CancellationToken ct)
    {
        var item = await FindAsync(id, ct);
        var wine = await catalog.GetAsync(item.CatalogWineId, ct);
        return new WatchlistEntryDto(item.Id, wine, item.Note, item.CreatedAt);
    }

    private async Task<WatchlistEntry> FindAsync(Guid id, CancellationToken ct) =>
        await db.WatchlistEntries.FirstOrDefaultAsync(e => e.Id == id && e.OwnerId == user.UserId, ct)
        ?? throw new NotFoundException("Eintrag auf der Merkliste nicht gefunden.");

    /// <summary>
    /// The draft's photos become the catalog wine's label when it has none yet (an existing label is never replaced);
    /// all other photos are removed together with the draft.
    /// </summary>
    private async Task TakeOverDraftAsync(CaptureDraft draft, CatalogWine entry, CancellationToken ct)
    {
        var keep = new HashSet<Guid>();
        if (entry.LabelImageId is null && entry.LabelSourceImageId is null)
        {
            entry.LabelSourceImageId = draft.FrontImageId;
            entry.LabelImageId = draft.LabelPreviewImageId;
            entry.LabelCornersJson = draft.LabelPreviewImageId is null ? null : draft.LabelCornersJson;
            entry.BottleShapeJson ??= draft.BottleShapeJson;
            keep.Add(draft.FrontImageId);
            if (draft.LabelPreviewImageId is { } previewId) keep.Add(previewId);
            if (entry.BottleImageId is null && draft.BottleImageId is { } bottleId)
            {
                entry.BottleImageId = bottleId;
                keep.Add(bottleId);
            }
        }
        if (entry.BackImageId is null && draft.BackImageId is { } backId)
        {
            entry.BackImageId = backId;
            keep.Add(backId);
        }
        var drop = new[] { draft.FrontImageId, draft.BackImageId, draft.LabelPreviewImageId, draft.BottleImageId }
            .Where(i => i is not null && !keep.Contains(i.Value));
        await images.RemoveAsync(drop, ct);
        db.CaptureDrafts.Remove(draft);
    }
}
