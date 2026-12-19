using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using WineCellar.Application.Capture;
using WineCellar.Domain;

namespace WineCellar.Application.Services;

/// <summary>
/// Shelf photos: label photos of one wine per rack slot, taken quickly (often offline) in the cellar and uploaded
/// later. Uploading costs no research; a research draft or an existing wine turns them into cellar bottles.
/// </summary>
public class ShelfPhotoService(
    IAppDbContext db,
    ICurrentUser user,
    ImageService images,
    CaptureService captures,
    CatalogService catalog,
    ICaptureQueue queue,
    TimeProvider time)
{
    private static readonly JsonSerializerOptions Json = JsonSerializerOptions.Web;

    /// <summary>Stores an upload from the device. The same client id returns the existing entry (no duplicate).</summary>
    public async Task<ShelfPhotoDto> UploadAsync(
        Guid clientId, Guid rackId, IReadOnlyList<ShelfSlotDto>? slots, int bottleCount,
        byte[]? front, byte[]? back, string? barcode, DateTime? capturedAt, CancellationToken ct = default)
    {
        if (clientId == Guid.Empty) throw new DomainException("Die Aufnahme hat keine Kennung.");
        var existing = await db.ShelfPhotos.FirstOrDefaultAsync(p => p.OwnerId == user.UserId && p.ClientId == clientId, ct);
        if (existing is not null) return (await ToDtosAsync([existing], ct))[0];

        if (front is null || front.Length == 0) throw new DomainException("Bitte ein Foto des Etiketts aufnehmen.");
        if (bottleCount is < 1 or > ShelfPhoto.MaxBottles)
            throw new DomainException($"Die Anzahl der Flaschen muss zwischen 1 und {ShelfPhoto.MaxBottles} liegen.");
        var rack = await db.Racks.FirstOrDefaultAsync(r => r.Id == rackId && r.OwnerId == user.UserId, ct)
                   ?? throw new NotFoundException("Regal nicht gefunden.");
        var cleanSlots = (slots ?? []).Distinct().ToList();
        if (cleanSlots.Count == 0) throw new DomainException("Bitte ein Fach wählen.");
        if (cleanSlots.Count > bottleCount) throw new DomainException("Es wurden mehr Fächer als Flaschen angegeben.");
        foreach (var s in cleanSlots) rack.EnsureContains(s.Row, s.Column);

        // A code recognized on the device is only kept when its check digit is right (never an error).
        var code = BarcodeNormalizer.TryNormalize(barcode);
        if (code is not null && !BarcodeNormalizer.HasValidCheckDigit(code)) code = null;

        var frontImage = images.Add(front);
        var backImage = back is { Length: > 0 } ? images.Add(back) : null;
        var now = time.GetUtcNow().UtcDateTime;
        var photo = new ShelfPhoto
        {
            OwnerId = user.UserId,
            ClientId = clientId,
            RackId = rack.Id,
            SlotsJson = JsonSerializer.Serialize(cleanSlots, Json),
            BottleCount = bottleCount,
            FrontImageId = frontImage.Id,
            BackImageId = backImage?.Id,
            Barcode = code,
            CapturedAt = capturedAt is { } at && at <= now ? DateTime.SpecifyKind(at, DateTimeKind.Utc) : now,
            UploadedAt = now
        };
        db.ShelfPhotos.Add(photo);
        try
        {
            await db.SaveChangesAsync(ct);
        }
        catch (DbUpdateException)
        {
            // The same upload arrived twice at the same moment: answer with the one that won.
            db.ShelfPhotos.Remove(photo);
            var winner = await db.ShelfPhotos.AsNoTracking()
                             .FirstOrDefaultAsync(p => p.OwnerId == user.UserId && p.ClientId == clientId, ct)
                         ?? throw new ConflictException("Die Aufnahme konnte nicht gespeichert werden. Bitte erneut versuchen.");
            return (await ToDtosAsync([winner], ct))[0];
        }
        return (await ToDtosAsync([photo], ct))[0];
    }

    /// <summary>Own shelf photos, oldest first (the order they were taken in the cellar).</summary>
    public async Task<IReadOnlyList<ShelfPhotoDto>> ListAsync(CancellationToken ct = default)
    {
        var photos = await db.ShelfPhotos.AsNoTracking().Where(p => p.OwnerId == user.UserId).ToListAsync(ct);
        return await ToDtosAsync(photos.OrderBy(p => p.CapturedAt).ToList(), ct);
    }

    public Task<int> CountAsync(CancellationToken ct = default) =>
        db.ShelfPhotos.CountAsync(p => p.OwnerId == user.UserId, ct);

    /// <summary>Deletes the shelf photo with its photos (and a draft made from it); its slots become free.</summary>
    public async Task DiscardAsync(Guid id, CancellationToken ct = default)
    {
        var photo = await FindAsync(id, ct);
        if (photo.DraftId is { } draftId && await db.CaptureDrafts.FirstOrDefaultAsync(d => d.Id == draftId, ct) is { } draft)
        {
            await images.RemoveAsync([draft.LabelPreviewImageId, draft.BottleImageId], ct);
            db.CaptureDrafts.Remove(draft);
        }
        await images.RemoveAsync([photo.FrontImageId, photo.BackImageId], ct);
        db.ShelfPhotos.Remove(photo);
        await db.SaveChangesAsync(ct);
    }

    /// <summary>
    /// Starts the research for the given open shelf photos in order, as many as today's limit allows; the rest stay
    /// open. Each becomes a normal capture draft with the photos, bottle count and barcode.
    /// </summary>
    public async Task<StartShelfResearchResultDto> StartResearchAsync(IReadOnlyList<Guid>? ids, CancellationToken ct = default)
    {
        captures.EnsureEnabled();
        var wanted = (ids ?? []).Distinct().ToList();
        if (wanted.Count == 0) throw new DomainException("Bitte mindestens ein Regalfoto auswählen.");
        var photos = await db.ShelfPhotos
            .Where(p => p.OwnerId == user.UserId && wanted.Contains(p.Id) && p.DraftId == null)
            .ToListAsync(ct);
        photos = photos.OrderBy(p => p.CapturedAt).ToList();

        var started = new List<ShelfPhoto>();
        string? message = null;
        foreach (var photo in photos)
        {
            var draft = new CaptureDraft
            {
                OwnerId = user.UserId,
                FrontImageId = photo.FrontImageId,
                BackImageId = photo.BackImageId,
                Target = CaptureTarget.Cellar,
                BottleCount = photo.BottleCount,
                Barcode = photo.Barcode,
                ShelfPhotoId = photo.Id,
                CreatedAt = time.GetUtcNow().UtcDateTime
            };
            db.CaptureDrafts.Add(draft);
            photo.DraftId = draft.Id;
            try
            {
                await captures.ConsumeQuotaAndSaveAsync(ct);
            }
            catch (QuotaExceededException e)
            {
                db.CaptureDrafts.Remove(draft);
                photo.DraftId = null;
                message = e.Message;
                break;
            }
            started.Add(photo);
        }
        if (started.Count > 0) queue.Notify();
        var notStarted = photos.Count - started.Count;
        return new StartShelfResearchResultDto(await ToDtosAsync(started, ct), notStarted,
            notStarted > 0 ? message ?? "Nicht alle Recherchen konnten gestartet werden." : null);
    }

    /// <summary>
    /// Assigns the photographed bottles to a wine without research: adds them to the cellar entry (or creates it)
    /// and places them into the recorded slots that are still free. The shelf photo is done afterwards.
    /// </summary>
    public async Task<ShelfPlacementResultDto> AssignAsync(Guid id, AssignShelfPhotoRequest request, CancellationToken ct = default)
    {
        var photo = await FindAsync(id, ct);
        if (photo.DraftId is not null)
            throw new ConflictException("Für dieses Regalfoto läuft bereits eine Recherche. Bitte den Entwurf übernehmen oder verwerfen.");

        await catalog.AddToCellarAsync(request.CatalogWineId, new AddToCellarRequest(photo.BottleCount), ct);
        var wine = await db.Wines.Include(w => w.Catalog).Include(w => w.Slots).ThenInclude(s => s.Rack)
            .FirstAsync(w => w.OwnerId == user.UserId && w.CatalogWineId == request.CatalogWineId, ct);

        // A wine without any picture gets the photos; otherwise they are not needed any more.
        var keep = new HashSet<Guid>();
        if (wine.Catalog.LabelImageId is null && wine.Catalog.LabelSourceImageId is null)
        {
            wine.Catalog.LabelSourceImageId = photo.FrontImageId;
            keep.Add(photo.FrontImageId);
        }
        if (photo.BackImageId is { } backId && wine.Catalog.BackImageId is null)
        {
            wine.Catalog.BackImageId = backId;
            keep.Add(backId);
        }
        await images.RemoveAsync(new Guid?[] { photo.FrontImageId, photo.BackImageId }.Where(i => i is not null && !keep.Contains(i.Value)), ct);

        var (placed, notPlaced) = await PlaceIntoRecordedSlotsAsync(db, user.UserId, photo, wine, photo.BottleCount, ct);
        db.ShelfPhotos.Remove(photo);
        await db.SaveChangesAsync(ct);
        return new ShelfPlacementResultDto(wine.ToDto(), placed, notPlaced);
    }

    // ----- shared with capture and placement -----

    /// <summary>
    /// Puts up to <paramref name="count"/> not placed bottles of the wine into the shelf photo's slots that are still
    /// free (nothing is saved). Returns how many went in and how many did not.
    /// </summary>
    internal static async Task<(int Placed, int NotPlaced)> PlaceIntoRecordedSlotsAsync(
        IAppDbContext db, string ownerId, ShelfPhoto photo, Wine wine, int count, CancellationToken ct)
    {
        var unplacedBottles = Math.Max(0, wine.Quantity - wine.Slots.Count);
        var wanted = Math.Min(count, unplacedBottles);
        if (wanted == 0) return (0, 0);
        var rack = photo.RackId is { } rackId
            ? await db.Racks.Include(r => r.Slots).FirstOrDefaultAsync(r => r.Id == rackId && r.OwnerId == ownerId, ct)
            : null;
        var placed = 0;
        if (rack is not null)
        {
            foreach (var slot in ReadSlots(photo.SlotsJson))
            {
                if (placed == wanted) break;
                if (!rack.Contains(slot.Row, slot.Column) || rack.Slots.Any(s => s.Row == slot.Row && s.Column == slot.Column)) continue;
                var added = new RackSlot
                {
                    RackId = rack.Id, Rack = rack, Row = slot.Row, Column = slot.Column,
                    WineId = wine.Id, Wine = wine, OwnerId = ownerId
                };
                db.RackSlots.Add(added);
                rack.Slots.Add(added);
                if (!wine.Slots.Contains(added)) wine.Slots.Add(added);
                placed++;
            }
        }
        return (placed, wanted - placed);
    }

    /// <summary>Slots with an open shelf photo per rack (they count as taken for suggestions).</summary>
    public static async Task<Dictionary<Guid, IReadOnlySet<(int Row, int Column)>>> ReservedSlotsAsync(
        IAppDbContext db, string ownerId, CancellationToken ct)
    {
        var photos = await db.ShelfPhotos.AsNoTracking()
            .Where(p => p.OwnerId == ownerId && p.RackId != null)
            .Select(p => new { p.RackId, p.SlotsJson })
            .ToListAsync(ct);
        return photos
            .GroupBy(p => p.RackId!.Value)
            .ToDictionary(
                g => g.Key,
                g => (IReadOnlySet<(int Row, int Column)>)g.SelectMany(p => ReadSlots(p.SlotsJson)).Select(s => (s.Row, s.Column)).ToHashSet());
    }

    internal static IReadOnlyList<ShelfSlotDto> ReadSlots(string? json) =>
        string.IsNullOrEmpty(json) ? [] : JsonSerializer.Deserialize<List<ShelfSlotDto>>(json, Json) ?? [];

    // ----- helpers -----

    private async Task<ShelfPhoto> FindAsync(Guid id, CancellationToken ct) =>
        await db.ShelfPhotos.FirstOrDefaultAsync(p => p.Id == id && p.OwnerId == user.UserId, ct)
        ?? throw new NotFoundException("Regalfoto nicht gefunden.");

    private async Task<IReadOnlyList<ShelfPhotoDto>> ToDtosAsync(IReadOnlyList<ShelfPhoto> photos, CancellationToken ct)
    {
        var rackIds = photos.Where(p => p.RackId != null).Select(p => p.RackId!.Value).Distinct().ToList();
        var rackNames = await db.Racks.AsNoTracking().Where(r => rackIds.Contains(r.Id))
            .ToDictionaryAsync(r => r.Id, r => r.Name, ct);
        var draftIds = photos.Where(p => p.DraftId != null).Select(p => p.DraftId!.Value).ToList();
        var drafts = await db.CaptureDrafts.AsNoTracking().Where(d => draftIds.Contains(d.Id))
            .ToDictionaryAsync(d => d.Id, ct);

        return photos.Select(p =>
        {
            var draft = p.DraftId is { } did && drafts.TryGetValue(did, out var d) ? d : null;
            var result = draft is null ? null : CaptureService.ReadResult(draft.ResultJson);
            var state = draft?.Status switch
            {
                null => ShelfPhotoState.Open,
                CaptureStatus.Ready => ShelfPhotoState.Ready,
                CaptureStatus.Failed => ShelfPhotoState.Failed,
                _ => ShelfPhotoState.Researching
            };
            return new ShelfPhotoDto(p.Id, p.ClientId, p.RackId,
                p.RackId is { } rid && rackNames.TryGetValue(rid, out var name) ? name : null,
                ReadSlots(p.SlotsJson), p.BottleCount, p.FrontImageId, p.BackImageId, p.Barcode, p.CapturedAt,
                state, draft?.Id, result?.Name?.Value, result?.Vintage?.Value, draft?.Error);
        }).ToList();
    }
}
