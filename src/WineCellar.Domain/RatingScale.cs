namespace WineCellar.Domain;

/// <summary>The personal rating scale of the app: 0.5 to 5 stars in half steps, "Top" (6) and "Hammer" (7).</summary>
public static class RatingScale
{
    public const double Top = 6;
    public const double Hammer = 7;

    public static void EnsureValid(double? rating)
    {
        if (rating is not { } r) return;
        if (r == Top || r == Hammer) return;
        if (r < 0.5 || r > 5 || Math.Abs(r * 2 - Math.Round(r * 2)) > 1e-9)
            throw new DomainException(
                "Ungültige Bewertung: erlaubt sind 0,5 bis 5 Sterne in Halbschritten sowie Top (6) und Hammer (7).");
    }
}
