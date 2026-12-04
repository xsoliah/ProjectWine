namespace WineCellar.Domain;

/// <summary>How a rack is built. Closed/Open/Metal are grids of Height x Width slots; Barrel is a lying wine barrel.</summary>
public enum RackType
{
    Closed = 0,
    Open = 1,
    Metal = 2,
    Barrel = 3,
}

/// <summary>Size of a barrel rack: Small ≈ barrique 225 l, Large ≈ 500 l.</summary>
public enum BarrelSize
{
    Small = 0,
    Large = 1,
}

/// <summary>
/// Places in a lying barrel with a shelf board in the middle. Bottles lie in pyramid stacks: above the shelf the
/// widest layer lies on the board, below it the widest layer lies right under the board. Rows run from the top
/// (row 1 = top layer of the upper compartment) to the bottom, columns from the left (1 .. width of that layer).
/// </summary>
public static class BarrelLayout
{
    public const double BottleCm = 8;
    public const double ShelfCm = 2;
    public const double StaveCm = 3;

    /// <summary>How much wider the barrel is in the middle than at its ends (per side).</summary>
    public const double BulgeCm = 4;
    public const int DepthCm = 90;

    private static readonly int[] Small = [3, 4, 5, 5, 4, 3];
    private static readonly int[] Large = [4, 5, 6, 7, 7, 6, 5, 4];

    /// <summary>Number of places per row, top to bottom.</summary>
    public static IReadOnlyList<int> RowWidths(BarrelSize size) => size == BarrelSize.Large ? Large : Small;

    /// <summary>Layers per compartment (upper = lower).</summary>
    public static int LayersPerCompartment(BarrelSize size) => RowWidths(size).Count / 2;

    public static int Capacity(BarrelSize size) => RowWidths(size).Sum();

    public static bool Contains(BarrelSize size, int row, int column)
    {
        var widths = RowWidths(size);
        return row >= 1 && row <= widths.Count && column >= 1 && column <= widths[row - 1];
    }

    /// <summary>True for the upper compartment (above the shelf board).</summary>
    public static bool IsUpper(BarrelSize size, int row) => row <= LayersPerCompartment(size);

    /// <summary>Layer within the compartment, counted from the bottom (1 = lowest layer).</summary>
    public static int Layer(BarrelSize size, int row)
    {
        var n = LayersPerCompartment(size);
        return IsUpper(size, row) ? n - row + 1 : 2 * n - row + 1;
    }

    /// <summary>Centre of a place in cm, relative to the barrel axis (x to the right, y up).</summary>
    public static (double X, double Y) Center(BarrelSize size, int row, int column)
    {
        var n = LayersPerCompartment(size);
        var fromShelf = IsUpper(size, row) ? n - row : row - n - 1; // 0 = layer next to the board
        var y = ShelfCm / 2 + BottleCm / 2 + fromShelf * BottleCm * Math.Sqrt(3) / 2;
        var width = RowWidths(size)[row - 1];
        var x = (column - (width + 1) / 2.0) * BottleCm;
        return (x, IsUpper(size, row) ? y : -y);
    }

    /// <summary>Inner diameter: every bottle lies fully inside, with 1 cm to spare.</summary>
    public static double InnerDiameterCm(BarrelSize size)
    {
        var widths = RowWidths(size);
        var r = 0.0;
        for (var row = 1; row <= widths.Count; row++)
        for (var column = 1; column <= widths[row - 1]; column++)
        {
            var (x, y) = Center(size, row, column);
            r = Math.Max(r, Math.Sqrt(x * x + y * y) + BottleCm / 2 + 1);
        }
        return 2 * r;
    }

    /// <summary>Outer diameter at the belly in whole cm (staves and bulge included): width and height of the barrel in the room.</summary>
    public static int OuterDiameterCm(BarrelSize size) => (int)Math.Ceiling(InnerDiameterCm(size) + 2 * (StaveCm + BulgeCm));

    /// <summary>"oben, Lage 2, Position 3".</summary>
    public static string Describe(BarrelSize size, int row, int column) =>
        $"{(IsUpper(size, row) ? "oben" : "unten")}, Lage {Layer(size, row)}, Position {column}";
}
