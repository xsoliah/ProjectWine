using Microsoft.EntityFrameworkCore;
using WineCellar.Application.Capture;
using WineCellar.Domain;

namespace WineCellar.Application.Services;

/// <summary>
/// The label image of a wine: only the label, cut out of an original photo with four corners and stored in the
/// standard portrait format. The original photo is kept (privately) so the cut can be adjusted later.
/// Nothing here triggers a research or counts towards the daily limit.
/// </summary>
public class LabelImageService(IAppDbContext db, ICurrentUser user, ImageService images, ILabelImageExtractor extractor, LabelJudge? judge = null)
{
    /// <summary>Sets or replaces the label image from a new photo and the corners chosen in the editor.</summary>
    public async Task<WineDto> SetAsync(Guid wineId, byte[] photo, IReadOnlyList<LabelPointDto>? corners, CancellationToken ct = default)
    {
        var wine = await FindWineAsync(wineId, ct);
        var labelCorners = LabelCornersJson.FromDto(corners);
        var source = images.Add(photo);
        var labelBytes = extractor.Extract(photo, labelCorners);
        var label = images.AddGenerated(labelBytes, LabelImageFormat.ContentType, user.UserId);

        // Shared catalog: only a better label replaces the current one; the loser's images are not kept.
        var verdict = await (judge ?? new LabelJudge()).JudgeAsync(labelBytes, LabelImageFormat.ContentType,
            wine.Catalog.LabelImageId is not null, wine.Catalog.LabelScore, ct);
        if (!verdict.Accepted)
        {
            db.StoredImages.Remove(source);
            db.StoredImages.Remove(label);
            return wine.ToDto() with { Submission = verdict.Submission };
        }

        // The bottle measurements belong to the old photo.
        await images.RemoveAsync([wine.Catalog.LabelImageId, wine.Catalog.LabelSourceImageId, wine.Catalog.BottleImageId], ct);
        wine.Catalog.BottleImageId = null;
        wine.Catalog.BottleShapeJson = null;
        wine.Catalog.LabelImageId = label.Id;
        wine.Catalog.LabelSourceImageId = source.Id;
        wine.Catalog.LabelCornersJson = LabelCornersJson.Serialize(labelCorners);
        wine.Catalog.LabelScore = verdict.Score;
        wine.Catalog.Touch(user.UserId, DateTime.UtcNow);
        await db.SaveChangesAsync(ct);
        return wine.ToDto() with { Submission = verdict.Submission };
    }

    /// <summary>Cuts the label again from the stored original photo with adjusted corners.</summary>
    public async Task<WineDto> SetCornersAsync(Guid wineId, IReadOnlyList<LabelPointDto>? corners, CancellationToken ct = default)
    {
        var wine = await FindWineAsync(wineId, ct);
        if (wine.Catalog.LabelSourceImageId is not { } sourceId)
            throw new DomainException("Für diesen Wein ist kein Originalfoto gespeichert. Bitte ein neues Foto wählen.");
        var labelCorners = LabelCornersJson.FromDto(corners);
        var source = await images.GetAsync(sourceId, ct);
        var label = images.AddGenerated(extractor.Extract(source.Data, labelCorners), LabelImageFormat.ContentType, user.UserId);

        await images.RemoveAsync([wine.Catalog.LabelImageId], ct);
        wine.Catalog.LabelImageId = label.Id;
        wine.Catalog.LabelCornersJson = LabelCornersJson.Serialize(labelCorners);
        await db.SaveChangesAsync(ct);
        return wine.ToDto();
    }

    /// <summary>Removes the label image together with its original photo.</summary>
    public async Task<WineDto> RemoveAsync(Guid wineId, CancellationToken ct = default)
    {
        var wine = await FindWineAsync(wineId, ct);
        await images.RemoveAsync([wine.Catalog.LabelImageId, wine.Catalog.LabelSourceImageId, wine.Catalog.BottleImageId], ct);
        wine.Catalog.BottleImageId = null;
        wine.Catalog.BottleShapeJson = null;
        wine.Catalog.LabelImageId = null;
        wine.Catalog.LabelScore = null;
        wine.Catalog.LabelSourceImageId = null;
        wine.Catalog.LabelCornersJson = null;
        await db.SaveChangesAsync(ct);
        return wine.ToDto();
    }

    private async Task<Wine> FindWineAsync(Guid id, CancellationToken ct) =>
        await db.Wines
            .Include(w => w.Slots).ThenInclude(s => s.Rack)
            .FirstOrDefaultAsync(w => w.Id == id && w.OwnerId == user.UserId, ct)
        ?? throw new NotFoundException("Wein nicht gefunden.");
}
