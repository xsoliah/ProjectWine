namespace WineCellar.Domain;

/// <summary>
/// A quick capture made in the cellar (often offline): label photos of one wine and the rack slots its bottles lie in.
/// It is turned into a wine later - by a research draft or by assigning an existing wine.
/// </summary>
public class ShelfPhoto
{
    public const int MaxBottles = 99;

    public Guid Id { get; set; } = Guid.NewGuid();
    public string OwnerId { get; set; } = string.Empty;

    /// <summary>Id generated on the device; a repeated upload with the same id returns the existing entry.</summary>
    public Guid ClientId { get; set; }

    /// <summary>The rack; null when the rack was deleted meanwhile.</summary>
    public Guid? RackId { get; set; }

    /// <summary>Recorded slots as JSON array of {row, column}; as many as bottles (or fewer when the row was full).</summary>
    public string SlotsJson { get; set; } = "[]";

    public int BottleCount { get; set; } = 1;
    public Guid FrontImageId { get; set; }
    public Guid? BackImageId { get; set; }

    /// <summary>Barcode recognized on the device (validated), if any.</summary>
    public string? Barcode { get; set; }

    public DateTime CapturedAt { get; set; }
    public DateTime UploadedAt { get; set; } = DateTime.UtcNow;

    /// <summary>The research draft made from this photo, if one was started.</summary>
    public Guid? DraftId { get; set; }
}
