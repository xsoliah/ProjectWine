using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using WineCellar.Application.Capture;
using WineCellar.Domain;

namespace WineCellar.Application.Services;

/// <summary>Photo capture drafts of the current user: create, list, review, adjust the label cut, accept, discard.</summary>
public class CaptureService(
    IAppDbContext db,
    ICurrentUser user,
    ImageService images,
    ILabelImageExtractor extractor,
    BottleAnalyzer bottles,
    ICaptureAvailability availability,
    ICaptureQueue queue,
    IOptions<PhotoCaptureOptions> options,
    TimeProvider time,
    FeedPublisher feed,
    CatalogService catalog,
    LabelJudge? judge = null)
{
    private int Limit => options.Value.DailyLimitPerUser;

    public async Task<CaptureQuotaDto> GetQuotaAsync(CancellationToken ct = default)
    {
        var today = Today();
        var used = await db.CaptureUsages
            .Where(u => u.OwnerId == user.UserId && u.Day == today)
            .Select(u => u.Count)
            .FirstOrDefaultAsync(ct);
        return new CaptureQuotaDto(Limit, used, Math.Max(0, Limit - used), availability.IsEnabled);
    }

    /// <summary>Stores the photos and a waiting draft; the research runs in the background.</summary>
    public async Task<CaptureSummaryDto> CreateAsync(byte[]? front, byte[]? back, int bottleCount, string? note, string? barcode = null, CaptureTarget target = CaptureTarget.Cellar, CancellationToken ct = default)
    {
        EnsureEnabled();
        if (front is null || front.Length == 0) throw new DomainException("Bitte ein Foto des Etiketts aufnehmen.");
        if (target == CaptureTarget.Cellar && bottleCount is < 1 or > 999) throw new DomainException("Die Anzahl der Flaschen muss zwischen 1 und 999 liegen.");
        var cleanNote = Mapping.Clean(note);
        if (cleanNote?.Length > CaptureDraft.MaxNoteLength)
            throw new DomainException($"Die Notiz darf höchstens {CaptureDraft.MaxNoteLength} Zeichen lang sein.");

        string? cleanBarcode = null;
        if (!string.IsNullOrWhiteSpace(barcode))
        {
            cleanBarcode = BarcodeNormalizer.Normalize(barcode);
            if (!BarcodeNormalizer.HasValidCheckDigit(cleanBarcode))
                throw new DomainException($"Der Barcode '{barcode}' ist ungültig (die Prüfziffer stimmt nicht). Bitte prüfen.");
        }

        // Validate the files before counting anything against the limit.
        var frontImage = images.Add(front);
        var backImage = back is { Length: > 0 } ? images.Add(back) : null;
        var draft = new CaptureDraft
        {
            OwnerId = user.UserId,
            FrontImageId = frontImage.Id,
            BackImageId = backImage?.Id,
            Target = target,
            BottleCount = target == CaptureTarget.Cellar ? bottleCount : 1,
            UserNote = cleanNote,
            Barcode = cleanBarcode,
            CreatedAt = time.GetUtcNow().UtcDateTime
        };
        db.CaptureDrafts.Add(draft);
        await ConsumeQuotaAndSaveAsync(ct);
        queue.Notify();
        return ToSummary(draft, null);
    }

    /// <summary>Own drafts, newest first. Also wakes the worker in case it missed pending drafts.</summary>
    public async Task<IReadOnlyList<CaptureSummaryDto>> ListAsync(CancellationToken ct = default)
    {
        var drafts = await db.CaptureDrafts.AsNoTracking()
            .Where(d => d.OwnerId == user.UserId)
            .ToListAsync(ct);
        if (drafts.Any(d => d.Status == CaptureStatus.Pending)) queue.Notify();
        return drafts
            .OrderByDescending(d => d.CreatedAt)
            .Select(d => ToSummary(d, ReadResult(d.ResultJson)))
            .ToList();
    }

    /// <summary>Number of finished drafts not yet taken over (navigation badge).</summary>
    public Task<int> CountReadyAsync(CancellationToken ct = default) =>
        db.CaptureDrafts.CountAsync(d => d.OwnerId == user.UserId && d.Status == CaptureStatus.Ready, ct);

    /// <summary>Finished and all drafts (the navigation shows "Entwürfe" on phones only when there are any).</summary>
    public async Task<CaptureCountsDto> CountAsync(CancellationToken ct = default)
    {
        var statuses = await db.CaptureDrafts.Where(d => d.OwnerId == user.UserId).Select(d => d.Status).ToListAsync(ct);
        var shelfPhotos = await db.ShelfPhotos.CountAsync(p => p.OwnerId == user.UserId && p.DraftId == null, ct);
        return new CaptureCountsDto(statuses.Count(s => s == CaptureStatus.Ready), statuses.Count, shelfPhotos);
    }

    public async Task<CaptureDetailDto> GetAsync(Guid id, CancellationToken ct = default)
    {
        var draft = await FindAsync(id, ct);
        var result = ReadResult(draft.ResultJson);
        var sources = string.IsNullOrEmpty(draft.SourcesJson)
            ? []
            : JsonSerializer.Deserialize<List<WebSource>>(draft.SourcesJson, LabelCornersJson.Options) ?? [];

        // Matches by name, alias, language variant and small spelling differences; nothing is created here
        // (what is missing is created when the draft becomes a wine).
        var resolved = await new OriginResolver(db, user).ResolveAsync(
            null, result?.Country?.Value, result?.Country?.Value is null ? null : result.Region?.Value, create: false, ct);
        Guid? countryId = resolved.Country?.Id, regionId = resolved.Region?.Id;

        var ownGrapes = await db.GrapeVarieties
            .Select(g => new { g.Id, g.NormalizedName }).ToListAsync(ct);
        var grapes = (result?.Grapes ?? [])
            .Select(g => new CaptureGrapeDto(g.Name, g.Percent, g.Source,
                ownGrapes.FirstOrDefault(o => o.NormalizedName == OriginName.Normalize(g.Name))?.Id))
            .ToList();

        var existing = result is null ? null : await FindExistingWineAsync(result, ct);
        // Not in the own cellar: the shared catalog may know the wine already, so it is offered instead of a new one.
        var catalogMatch = result is null || existing is not null ? null : await catalog.MatchAsync(
            result.Producer?.Value, result.Name?.Value, result.Vintage?.Value,
            result.BottleSizeMl?.Value ?? 750, result.Barcode?.Value, ct);
        var corners = LabelCornersJson.Deserialize(draft.LabelCornersJson);
        var webFound = result is not null && FieldsOf(result).Any(s => s == FieldSource.Web);

        return new CaptureDetailDto(
            ToSummary(draft, result),
            draft.BackImageId,
            draft.UserNote,
            corners is null ? null : LabelCornersJson.ToDto(corners),
            corners is not null,
            result?.Summary,
            NothingFoundOnWeb: draft.Status == CaptureStatus.Ready && !webFound,
            F(result?.Name), F(result?.Producer), F(result?.Vintage), F(result?.Type), F(result?.Country),
            F(result?.Region), F(result?.BottleSizeMl), F(result?.DrinkFrom), F(result?.DrinkUntil), F(result?.DrinkPeak), F(result?.DrinkSpread),
            F(result?.Barcode), F(result?.Notes),
            grapes, sources, countryId, regionId, existing?.ToDto(),
            draft.BottleImageId, BottleShapeJson.Deserialize(draft.BottleShapeJson), F(result?.AlcoholPercent), catalogMatch);
    }

    /// <summary>Researches the draft again (failed or finished); counts towards the daily limit.</summary>
    public async Task<CaptureSummaryDto> RetryAsync(Guid id, CancellationToken ct = default)
    {
        EnsureEnabled();
        var draft = await FindAsync(id, ct);
        if (draft.Status is CaptureStatus.Pending or CaptureStatus.Researching)
            throw new ConflictException("Dieser Entwurf wird bereits recherchiert.");

        await images.RemoveAsync([draft.LabelPreviewImageId, draft.BottleImageId], ct);
        draft.BottleShapeJson = null;
        draft.BottleImageId = null;
        draft.Status = CaptureStatus.Pending;
        draft.Attempts = 0;
        draft.Error = null;
        draft.ResultJson = null;
        draft.SourcesJson = null;
        draft.LabelCornersJson = null;
        draft.LabelPreviewImageId = null;
        draft.StartedAt = null;
        draft.CompletedAt = null;
        draft.Touch();
        await ConsumeQuotaAndSaveAsync(ct);
        queue.Notify();
        return ToSummary(draft, null);
    }

    /// <summary>Adjusts the label corners of a finished draft and cuts the preview again (no research, no quota).</summary>
    public async Task<CaptureDetailDto> SetLabelCornersAsync(Guid id, IReadOnlyList<LabelPointDto>? corners, CancellationToken ct = default)
    {
        var draft = await FindAsync(id, ct);
        if (draft.Status != CaptureStatus.Ready)
            throw new ConflictException("Der Zuschnitt kann erst angepasst werden, wenn die Recherche fertig ist.");
        var labelCorners = LabelCornersJson.FromDto(corners);
        var front = await images.GetAsync(draft.FrontImageId, ct);
        var preview = images.AddGenerated(extractor.Extract(front.Data, labelCorners), LabelImageFormat.ContentType, user.UserId);

        await images.RemoveAsync([draft.LabelPreviewImageId], ct);
        draft.LabelPreviewImageId = preview.Id;
        draft.LabelCornersJson = LabelCornersJson.Serialize(labelCorners);
        draft.Touch();
        await db.SaveChangesAsync(ct);
        return await GetAsync(id, ct);
    }

    /// <summary>
    /// Adjusts the bottle of a finished draft (outline and/or label placement) and cuts the bottle image again;
    /// confirms the bottle. No research, no quota.
    /// </summary>
    public async Task<CaptureDetailDto> SetBottleShapeAsync(Guid id, SetBottleShapeRequest request, CancellationToken ct = default)
    {
        var draft = await FindAsync(id, ct);
        if (draft.Status != CaptureStatus.Ready)
            throw new ConflictException("Die Flasche kann erst angepasst werden, wenn die Recherche fertig ist.");
        var placement = request.Label ?? throw new DomainException("Bitte die Lage des Etiketts angeben.");
        var front = await images.GetAsync(draft.FrontImageId, ct);
        var type = ReadResult(draft.ResultJson)?.Type?.Value ?? WineType.Red;
        var analysis = bottles.Adjust(front.Data, BottleShapeJson.Deserialize(draft.BottleShapeJson),
            ToOutline(request.Outline), placement, type);

        await images.RemoveAsync([draft.BottleImageId], ct);
        draft.BottleImageId = analysis.Image is { } png
            ? images.AddGenerated(png, BottleImageFormat.ContentType, user.UserId).Id
            : null;
        draft.BottleShapeJson = BottleShapeJson.Serialize(analysis.Shape);
        draft.Touch();
        await db.SaveChangesAsync(ct);
        return await GetAsync(id, ct);
    }

    /// <summary>Outline points of a request; null when none were sent.</summary>
    internal static IReadOnlyList<LabelPoint>? ToOutline(IReadOnlyList<LabelPointDto>? points) =>
        points?.Select(p => new LabelPoint(p.X, p.Y)).ToList();

    /// <summary>
    /// Takes over a finished draft: either it belongs to the wine just created from the form (the extracted label
    /// becomes its label image, the front photo its original), or its bottles are added to an existing wine.
    /// The draft is deleted afterwards.
    /// </summary>
    public async Task<WineDto> AcceptAsync(Guid id, AcceptCaptureRequest request, CancellationToken ct = default)
    {
        var draft = await FindAsync(id, ct);
        if (draft.Status != CaptureStatus.Ready)
            throw new ConflictException("Nur fertig recherchierte Entwürfe können übernommen werden.");
        if (draft.Target == CaptureTarget.Tasting)
            throw new ConflictException("Dieser Entwurf ist für eine Verkostung bestimmt und wird über das Verkostungsbuch übernommen.");
        if (draft.Target == CaptureTarget.Watchlist)
            throw new ConflictException("Dieser Entwurf ist für die Merkliste bestimmt und wird über die Merkliste übernommen.");
        if ((request.WineId is null) == (request.AddToWineId is null))
            throw new DomainException("Bitte entweder den neuen Wein oder den Wein angeben, zu dem Flaschen hinzukommen.");

        var wine = await db.Wines
            .Include(w => w.Slots).ThenInclude(s => s.Rack)
            .FirstOrDefaultAsync(w => w.Id == (request.WineId ?? request.AddToWineId) && w.OwnerId == user.UserId, ct)
            ?? throw new NotFoundException("Wein nicht gefunden.");

        if (request.AddToWineId is not null)
        {
            var added = request.Count ?? draft.BottleCount;
            wine.AddBottles(added);
            feed.RecordStored(wine, added);
        }

        var keep = new HashSet<Guid>();
        // New cellar entry, or an existing wine without a picture: the draft's photos become its label image.
        // The catalog wine may already carry another user's label: then only a better one replaces it.
        var takeLabel = request.WineId is not null || (wine.Catalog.LabelImageId is null && wine.Catalog.LabelSourceImageId is null);
        LabelSubmissionDto? submission = null;
        if (takeLabel && wine.Catalog.LabelImageId is not null && draft.LabelPreviewImageId is { } candidate)
        {
            var preview = await images.GetAsync(candidate, ct);
            var verdict = await (judge ?? new LabelJudge()).JudgeAsync(preview.Data, preview.ContentType, true, wine.Catalog.LabelScore, ct);
            takeLabel = verdict.Accepted;
            submission = verdict.Submission;
            if (verdict.Accepted) wine.Catalog.LabelScore = verdict.Score;
        }
        else if (takeLabel && wine.Catalog.LabelImageId is not null)
            takeLabel = false; // no cut label in the draft: the existing catalog label stays
        if (takeLabel)
        {
            await images.RemoveAsync([wine.Catalog.LabelImageId, wine.Catalog.LabelSourceImageId, wine.Catalog.BottleImageId], ct);
            wine.Catalog.BottleShapeJson = draft.BottleShapeJson;
            wine.Catalog.BottleImageId = draft.BottleImageId;
            if (draft.BottleImageId is { } bottleId) keep.Add(bottleId);
            wine.Catalog.LabelSourceImageId = draft.FrontImageId;
            wine.Catalog.LabelImageId = draft.LabelPreviewImageId; // null when the corners were never confirmed
            wine.Catalog.LabelCornersJson = draft.LabelPreviewImageId is null ? null : draft.LabelCornersJson;
            keep.Add(draft.FrontImageId);
            if (draft.LabelPreviewImageId is { } previewId) keep.Add(previewId);
        }

        // The back photo is kept whole as the wine's back image, unless the wine already has one (never overwritten).
        if (draft.BackImageId is { } backId && wine.Catalog.BackImageId is null)
        {
            await images.RemoveAsync([wine.Catalog.BackImageId, wine.Catalog.BackSourceImageId], ct);
            wine.Catalog.BackImageId = backId;
            wine.Catalog.BackSourceImageId = null;
            wine.Catalog.BackCornersJson = null;
            keep.Add(backId);
        }

        var drop = new[] { draft.FrontImageId, draft.BackImageId, draft.LabelPreviewImageId, draft.BottleImageId }
            .Where(i => i is not null && !keep.Contains(i.Value));
        await images.RemoveAsync(drop, ct);

        // Made from a shelf photo: the bottles go straight into the photographed slots that are still free.
        int? shelfPlaced = null, shelfNotPlaced = null;
        if (draft.ShelfPhotoId is { } shelfId &&
            await db.ShelfPhotos.FirstOrDefaultAsync(p => p.Id == shelfId && p.OwnerId == user.UserId, ct) is { } shelf)
        {
            var count = request.AddToWineId is not null ? request.Count ?? draft.BottleCount : draft.BottleCount;
            (shelfPlaced, shelfNotPlaced) = await ShelfPhotoService.PlaceIntoRecordedSlotsAsync(db, user.UserId, shelf, wine, count, ct);
            db.ShelfPhotos.Remove(shelf);
        }
        db.CaptureDrafts.Remove(draft);
        // New wine: its "stored" activity was written when the wine was created, before the label existed.
        if (request.WineId is not null) await feed.AttachLabelAsync(wine, ct);
        await db.SaveChangesAsync(ct);
        return wine.ToDto() with { Submission = submission, ShelfPlaced = shelfPlaced, ShelfNotPlaced = shelfNotPlaced };
    }

    /// <summary>Deletes the draft with its photos in any state; a running research result is thrown away.</summary>
    public async Task DiscardAsync(Guid id, CancellationToken ct = default)
    {
        var draft = await FindAsync(id, ct);
        // From a shelf photo: the photos stay with it and it is open again (it is discarded on its own).
        var shelf = draft.ShelfPhotoId is { } shelfId
            ? await db.ShelfPhotos.FirstOrDefaultAsync(p => p.Id == shelfId && p.OwnerId == user.UserId, ct)
            : null;
        if (shelf is not null)
        {
            shelf.DraftId = null;
            await images.RemoveAsync([draft.LabelPreviewImageId, draft.BottleImageId], ct);
        }
        else
            await images.RemoveAsync([draft.FrontImageId, draft.BackImageId, draft.LabelPreviewImageId, draft.BottleImageId], ct);
        db.CaptureDrafts.Remove(draft);
        await db.SaveChangesAsync(ct);
    }

    // ----- helpers -----

    public void EnsureEnabled()
    {
        if (!availability.IsEnabled)
            throw new ServiceUnavailableException(
                "Die Foto-Erfassung ist nicht verfügbar: Auf dem Server ist kein Schlüssel für den KI-Dienst eingerichtet.");
    }

    private DateOnly Today() => DateOnly.FromDateTime(time.GetLocalNow().DateTime);

    /// <summary>Throws <see cref="QuotaExceededException"/> when today's limit is used up (nothing is counted).</summary>
    public async Task EnsureQuotaAvailableAsync(CancellationToken ct)
    {
        var used = await db.CaptureUsages
            .Where(u => u.OwnerId == user.UserId && u.Day == Today())
            .Select(u => u.Count)
            .FirstOrDefaultAsync(ct);
        if (used >= Limit)
            throw new QuotaExceededException($"Das Tageslimit von {Limit} Recherchen ist erreicht. Morgen geht es wieder.");
    }

    /// <summary>Counts one research for today and saves the pending changes in the same transaction.</summary>
    public async Task ConsumeQuotaAndSaveAsync(CancellationToken ct)
    {
        var today = Today();
        for (var attempt = 0; ; attempt++)
        {
            var usage = await db.CaptureUsages.FirstOrDefaultAsync(u => u.OwnerId == user.UserId && u.Day == today, ct);
            if (usage is null)
            {
                usage = new CaptureUsage { OwnerId = user.UserId, Day = today };
                db.CaptureUsages.Add(usage);
            }
            if (usage.Count >= Limit)
            {
                if (db.CaptureUsages.Entry(usage).State == EntityState.Added) db.CaptureUsages.Remove(usage);
                throw new QuotaExceededException(
                    $"Das Tageslimit von {Limit} Recherchen ist erreicht. Morgen geht es wieder.");
            }
            usage.Count++;
            try
            {
                await db.SaveChangesAsync(ct);
                return;
            }
            catch (DbUpdateException) when (attempt < 2)
            {
                // Another request counted at the same time (concurrency token or new row): reload and try again.
                if (db.CaptureUsages.Entry(usage).State == EntityState.Added) db.CaptureUsages.Remove(usage);
                else await db.CaptureUsages.Entry(usage).ReloadAsync(ct);
            }
        }
    }

    private async Task<CaptureDraft> FindAsync(Guid id, CancellationToken ct) =>
        await db.CaptureDrafts.FirstOrDefaultAsync(d => d.Id == id && d.OwnerId == user.UserId, ct)
        ?? throw new NotFoundException("Entwurf nicht gefunden.");

    /// <summary>Same barcode, or same name, producer and vintage (case-insensitive).</summary>
    private async Task<Wine?> FindExistingWineAsync(WineResearchResult result, CancellationToken ct)
    {
        var wines = db.Wines
            .Include(w => w.Slots).ThenInclude(s => s.Rack)
            .Where(w => w.OwnerId == user.UserId);

        if (BarcodeNormalizer.TryNormalize(result.Barcode?.Value) is { } code &&
            await wines.FirstOrDefaultAsync(w => w.Catalog.Barcode == code, ct) is { } byBarcode)
            return byBarcode;

        if (result.Name?.Value is not { } name) return null;
        var lowerName = name.Trim().ToLower();
        var lowerProducer = result.Producer?.Value.Trim().ToLower();
        var vintage = result.Vintage?.Value;
        return await wines.FirstOrDefaultAsync(w =>
            w.Catalog.Name.ToLower() == lowerName &&
            (lowerProducer == null ? w.Catalog.Producer == null : w.Catalog.Producer != null && w.Catalog.Producer.ToLower() == lowerProducer) &&
            w.Catalog.Vintage == vintage, ct);
    }

    internal static WineResearchResult? ReadResult(string? json) =>
        string.IsNullOrEmpty(json) ? null : JsonSerializer.Deserialize<WineResearchResult>(json, LabelCornersJson.Options);

    private static IEnumerable<FieldSource> FieldsOf(WineResearchResult r) =>
        new FieldSource?[]
            {
                r.Name?.Source, r.Producer?.Source, r.Vintage?.Source, r.Type?.Source, r.Country?.Source,
                r.Region?.Source, r.BottleSizeMl?.Source, r.DrinkFrom?.Source, r.DrinkUntil?.Source, r.DrinkPeak?.Source, r.DrinkSpread?.Source, r.AlcoholPercent?.Source,
                r.Barcode?.Source, r.Notes?.Source
            }
            .OfType<FieldSource>()
            .Concat(r.Grapes.Select(g => g.Source));

    private static FieldDto<T>? F<T>(Researched<T>? value) => value is null ? null : new FieldDto<T>(value.Value, value.Source);

    private static CaptureSummaryDto ToSummary(CaptureDraft d, WineResearchResult? r) => new(
        d.Id, d.Status, d.FrontImageId, d.LabelPreviewImageId, r?.Name?.Value, r?.Vintage?.Value, d.BottleCount,
        d.Error, d.CreatedAt, d.Target);
}
