namespace WineCellar.Domain;

/// <summary>A user's wine rack: a grid of Height rows x Width columns, each slot holds one bottle.</summary>
public class Rack
{
    public const int MaxNameLength = 100;
    public const int MaxSize = 50;

    public Guid Id { get; set; } = Guid.NewGuid();
    public string OwnerId { get; set; } = string.Empty;
    public string Name { get; private set; } = string.Empty;

    /// <summary>Trimmed, upper-case name; unique per owner.</summary>
    public string NormalizedName { get; private set; } = string.Empty;

    /// <summary>Number of rows (row 1 is the top row).</summary>
    public int Height { get; private set; }

    /// <summary>Number of columns (column 1 is the left column).</summary>
    public int Width { get; private set; }

    /// <summary>How the rack is built (closed, open, metal, barrel).</summary>
    public RackType Type { get; private set; } = RackType.Closed;

    /// <summary>Size of a barrel; only set when <see cref="Type"/> is <see cref="RackType.Barrel"/>.</summary>
    public BarrelSize? BarrelSize { get; private set; }

    public bool IsBarrel => Type == RackType.Barrel;


    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    /// <summary>Distance of the left edge of the footprint from the left wall in cm; null = not placed in the room.</summary>
    public int? PosX { get; private set; }

    /// <summary>Distance of the back edge of the footprint from the back wall in cm.</summary>
    public int? PosZ { get; private set; }

    /// <summary>Quarter turns clockwise (0-3); 0 = the front faces the front wall.</summary>
    public int? Rotation { get; private set; }

    /// <summary>Height of the rack above the floor in cm (0 = on the floor); only meaningful when placed.</summary>
    public int ElevationCm { get; private set; }

    public List<RackSlot> Slots { get; } = [];

    public int Capacity => IsBarrel ? BarrelLayout.Capacity(BarrelSize!.Value) : Height * Width;

    /// <summary>Width of the rack in the room in cm.</summary>
    public int WidthCm => IsBarrel ? BarrelLayout.OuterDiameterCm(BarrelSize!.Value) : Width * CellarRoom.CellCm;

    /// <summary>Height of the rack in cm.</summary>
    public int HeightCm => IsBarrel ? BarrelLayout.OuterDiameterCm(BarrelSize!.Value) : Height * CellarRoom.CellCm;

    /// <summary>Depth of the rack in the room in cm.</summary>
    public int DepthCm => IsBarrel ? BarrelLayout.DepthCm : CellarRoom.RackDepthCm;

    /// <summary>Human readable name of a slot ("Reihe 2, Spalte 3" or "oben, Lage 1, Position 2").</summary>
    public string DescribeSlot(int row, int column) =>
        IsBarrel ? BarrelLayout.Describe(BarrelSize!.Value, row, column) : $"Reihe {row}, Spalte {column}";

    public bool IsPlaced => PosX.HasValue && PosZ.HasValue && Rotation.HasValue;

    /// <summary>The floor area the rack occupies in the room (null when not placed).</summary>
    public Footprint? CurrentFootprint => IsPlaced ? FootprintAt(PosX!.Value, PosZ!.Value, Rotation!.Value) : null;

    /// <summary>The floor area for the given position and rotation, using the current size.</summary>
    public Footprint FootprintAt(int x, int z, int rotation)
    {
        var w = WidthCm;
        var d = DepthCm;
        return rotation % 2 == 0 ? new Footprint(x, z, w, d) : new Footprint(x, z, d, w);
    }

    public void Place(int x, int z, int rotation, int elevationCm = 0)
    {
        if (rotation is < 0 or > 3) throw new DomainException("Die Drehung muss 0°, 90°, 180° oder 270° betragen.");
        if (x is < 0 or > CellarRoom.MaxSizeCm || z is < 0 or > CellarRoom.MaxSizeCm)
            throw new DomainException("Die Position liegt außerhalb des zulässigen Bereichs.");
        if (elevationCm is < 0 or > CellarRoom.MaxElevationCm)
            throw new DomainException($"Die Höhe über dem Boden muss zwischen 0 und {CellarRoom.MaxElevationCm} cm liegen.");
        ElevationCm = elevationCm;
        PosX = x;
        PosZ = z;
        Rotation = rotation;
    }

    public void ClearPlacement()
    {
        PosX = null;
        PosZ = null;
        Rotation = null;
        ElevationCm = 0;
    }

    public void Set(string? name, int height, int width, RackType type = RackType.Closed, BarrelSize? barrelSize = null)
    {
        if (!Enum.IsDefined(type)) throw new DomainException("Unbekannter Regaltyp.");
        if (type == RackType.Barrel)
        {
            var size = barrelSize ?? throw new DomainException("Bitte die Größe des Weinfasses wählen.");
            if (!Enum.IsDefined(size)) throw new DomainException("Unbekannte Fassgröße.");
            var widths = BarrelLayout.RowWidths(size);
            height = widths.Count;
            width = widths.Max();
        }

        var trimmed = name?.Trim() ?? string.Empty;
        if (trimmed.Length == 0) throw new DomainException("Der Name des Regals darf nicht leer sein.");
        if (trimmed.Length > MaxNameLength)
            throw new DomainException($"Der Name des Regals darf höchstens {MaxNameLength} Zeichen lang sein.");
        if (height is < 1 or > MaxSize)
            throw new DomainException($"Die Höhe des Regals muss zwischen 1 und {MaxSize} Reihen liegen.");
        if (width is < 1 or > MaxSize)
            throw new DomainException($"Die Breite des Regals muss zwischen 1 und {MaxSize} Spalten liegen.");

        Name = trimmed;
        NormalizedName = OriginName.Normalize(trimmed);
        Height = height;
        Width = width;
        Type = type;
        BarrelSize = type == RackType.Barrel ? barrelSize : null;
    }

    public bool Contains(int row, int column) => IsBarrel
        ? BarrelLayout.Contains(BarrelSize!.Value, row, column)
        : row >= 1 && row <= Height && column >= 1 && column <= Width;

    /// <summary>Number of slots in a row (the same for every row except in a barrel).</summary>
    public int RowWidth(int row) => IsBarrel
        ? (row >= 1 && row <= Height ? BarrelLayout.RowWidths(BarrelSize!.Value)[row - 1] : 0)
        : Width;

    public void EnsureContains(int row, int column)
    {
        if (!Contains(row, column))
            throw new DomainException(
                IsBarrel
                    ? $"Den Platz Reihe {row}, Position {column} gibt es im Weinfass „{Name}“ nicht."
                    : $"Das Fach Reihe {row}, Spalte {column} liegt außerhalb des Regals „{Name}“ ({Height} × {Width}).");
    }
}

/// <summary>An occupied slot: one bottle of a wine in a rack. Free slots are not stored.</summary>
public class RackSlot
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid RackId { get; set; }
    public Rack Rack { get; set; } = null!;
    public int Row { get; set; }
    public int Column { get; set; }
    public Guid WineId { get; set; }
    public Wine Wine { get; set; } = null!;
    public string OwnerId { get; set; } = string.Empty;
}
