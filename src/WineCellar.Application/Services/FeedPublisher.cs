using Microsoft.EntityFrameworkCore;
using WineCellar.Domain;

namespace WineCellar.Application.Services;

/// <summary>
/// Writes the activities for the feed of friends. It only adds to the context; the calling service saves, so the
/// activity and the change that caused it are stored in one transaction. Only a snapshot of the wine is kept - never
/// price, counterparty or notes. Whether friends see an activity is decided when the feed is read ("share activity").
/// </summary>
public class FeedPublisher(IAppDbContext db)
{
    /// <summary>Bottles were put into the cellar (new wine or more bottles of an existing one). Nothing for 0 bottles.</summary>
    public void RecordStored(Wine wine, int quantity)
    {
        if (quantity <= 0) return;
        db.FeedEvents.Add(Snapshot(wine, FeedEventKind.Stored, quantity, rating: null, recordId: null));
    }

    /// <summary>Bottles were drunk, gifted or sold.</summary>
    public void RecordConsumed(Wine wine, ConsumptionRecord record) =>
        db.FeedEvents.Add(Snapshot(wine, record.Kind switch
        {
            ConsumptionKind.Drunk => FeedEventKind.Drunk,
            ConsumptionKind.Gifted => FeedEventKind.Gifted,
            _ => FeedEventKind.Sold
        }, record.Quantity, record.Kind == ConsumptionKind.Drunk ? record.Rating : null, record.Id));

    /// <summary>The label image only exists after a photo capture is accepted: add it to the activity of the new wine.</summary>
    public async Task AttachLabelAsync(Wine wine, CancellationToken ct)
    {
        if (wine.Catalog.LabelImageId is not { } labelId) return;
        var pending = await db.FeedEvents
            .Where(e => e.OwnerId == wine.OwnerId && e.WineId == wine.Id && e.LabelImageId == null)
            .ToListAsync(ct);
        foreach (var e in pending) e.LabelImageId = labelId;
    }

    /// <summary>Removes the activity of an archive entry that was undone.</summary>
    public async Task RemoveForRecordAsync(Guid consumptionRecordId, CancellationToken ct)
    {
        var events = await db.FeedEvents.Where(e => e.ConsumptionRecordId == consumptionRecordId).ToListAsync(ct);
        db.FeedEvents.RemoveRange(events);
    }

    /// <summary>Creates the activity of a new tasting. Shown at the time of the tasting; no wine of the cellar is involved.</summary>
    public void RecordTasting(Tasting tasting) => db.FeedEvents.Add(ForTasting(tasting, new FeedEvent()));

    /// <summary>Keeps the single activity of a tasting in line after it was edited (never creates a second one).</summary>
    public async Task SyncTastingAsync(Tasting tasting, CancellationToken ct)
    {
        var existing = await db.FeedEvents.FirstOrDefaultAsync(e => e.TastingId == tasting.Id, ct);
        if (existing is null) db.FeedEvents.Add(ForTasting(tasting, new FeedEvent()));
        else ForTasting(tasting, existing);
    }

    public async Task RemoveForTastingAsync(Guid tastingId, CancellationToken ct)
    {
        var events = await db.FeedEvents.Where(e => e.TastingId == tastingId).ToListAsync(ct);
        db.FeedEvents.RemoveRange(events);
    }

    private static FeedEvent Snapshot(Wine wine, FeedEventKind kind, int quantity, double? rating, Guid? recordId) => new()
    {
        OwnerId = wine.OwnerId,
        Kind = kind,
        Quantity = quantity,
        Rating = rating,
        WineId = wine.Id,
        ConsumptionRecordId = recordId,
        WineName = Cut(wine.Catalog.Name) ?? string.Empty,
        Producer = Cut(wine.Catalog.Producer),
        Vintage = wine.Catalog.Vintage,
        WineType = wine.Catalog.Type,
        OriginText = OriginText(wine),
        LabelImageId = wine.Catalog.LabelImageId,
        CreatedAt = DateTime.UtcNow
    };

    /// <summary>Only producer, name, vintage, type and rating of a tasting: no note, alcohol or grapes.</summary>
    private static FeedEvent ForTasting(Tasting t, FeedEvent e)
    {
        e.OwnerId = t.OwnerId;
        e.Kind = FeedEventKind.Tasted;
        e.Quantity = 1;
        e.Rating = t.Rating;
        e.TastingId = t.Id;
        e.WineName = Cut(t.Name ?? t.Producer) ?? string.Empty;
        e.Producer = t.Name is null ? null : Cut(t.Producer);
        e.Vintage = t.Vintage;
        e.WineType = t.Type;
        e.OriginText = null;
        e.LabelImageId = null;
        e.CreatedAt = t.TastedAt;
        return e;
    }

    internal static string? OriginText(Wine wine)
    {
        var parts = new[] { wine.Catalog.Region?.Name, wine.Catalog.Country?.Name }.Where(p => !string.IsNullOrWhiteSpace(p));
        var text = string.Join(", ", parts);
        return text.Length == 0 ? null : Cut(text, FeedEvent.MaxTextLength * 2);
    }

    private static string? Cut(string? value, int max = FeedEvent.MaxTextLength) =>
        value is null ? null : value.Length <= max ? value : value[..max];
}
