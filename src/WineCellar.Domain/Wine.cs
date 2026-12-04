namespace WineCellar.Domain;

/// <summary>
/// A user's cellar entry ("Kellereintrag"): refers to one <see cref="CatalogWine"/> and carries only what is personal -
/// the bottle count, price, notes, rack slots and the archive. Bottles that leave the cellar become
/// <see cref="ConsumptionRecord"/>s. At most one entry per user and catalog wine.
/// </summary>
public class Wine
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string OwnerId { get; set; } = string.Empty;

    public Guid CatalogWineId { get; set; }

    /// <summary>The shared master data (always loaded).</summary>
    public CatalogWine Catalog { get; set; } = null!;

    /// <summary>Bottles currently in the cellar.</summary>
    public int Quantity { get; private set; }

    public decimal? PurchasePrice { get; set; }
    public string? Notes { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public List<ConsumptionRecord> Records { get; } = [];

    /// <summary>Rack slots holding bottles of this wine (at most <see cref="Quantity"/>).</summary>
    public List<RackSlot> Slots { get; } = [];

    public void AddBottles(int count)
    {
        if (count <= 0) throw new DomainException("Die Anzahl muss größer als 0 sein.");
        Quantity += count;
    }

    /// <summary>Inventory correction (e.g. when editing a wine).</summary>
    public void SetQuantity(int quantity)
    {
        if (quantity < 0) throw new DomainException("Die Anzahl darf nicht negativ sein.");
        Quantity = quantity;
    }

    public void EnsureValid()
    {
        if (PurchasePrice is < 0m) throw new DomainException("Der Preis darf nicht negativ sein.");
        if (Notes?.Length > 4000) throw new DomainException("Die Notizen dürfen höchstens 4000 Zeichen lang sein.");
    }

    /// <summary>
    /// Removes bottles from the cellar and returns the archive entry for them.
    /// The caller is responsible for adding the record to the database context.
    /// </summary>
    public ConsumptionRecord Consume(
        ConsumptionKind kind,
        int quantity,
        DateOnly date,
        string? counterparty,
        decimal? price,
        double? rating,
        string? tastingNote)
    {
        if (quantity <= 0) throw new DomainException("Die Anzahl muss größer als 0 sein.");
        if (quantity > Quantity)
        {
            throw new DomainException(Quantity == 0
                ? "Es ist keine Flasche mehr im Keller."
                : $"Es sind nur {Quantity} Flasche(n) im Keller.");
        }

        var record = new ConsumptionRecord
        {
            WineId = Id,
            OwnerId = OwnerId,
            Kind = kind,
            Quantity = quantity,
            Date = date
        };
        record.UpdateDetails(rating, tastingNote, counterparty, price); // validates before we mutate
        Quantity -= quantity;
        return record;
    }
}
