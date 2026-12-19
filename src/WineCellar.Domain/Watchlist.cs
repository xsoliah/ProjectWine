namespace WineCellar.Domain;

/// <summary>A catalog wine the user wants to remember ("Merkliste"); private to the user, no bottle involved.</summary>
public class WatchlistEntry
{
    public const int MaxNoteLength = 500;

    public Guid Id { get; set; } = Guid.NewGuid();
    public string OwnerId { get; set; } = string.Empty;
    public Guid CatalogWineId { get; set; }
    public CatalogWine Catalog { get; set; } = null!;
    public string? Note { get; private set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public void SetNote(string? note)
    {
        var text = string.IsNullOrWhiteSpace(note) ? null : note.Trim();
        if (text is { Length: > MaxNoteLength })
            throw new DomainException($"Die Notiz darf höchstens {MaxNoteLength} Zeichen lang sein.");
        Note = text;
    }
}
