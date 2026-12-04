using System.Globalization;
using System.Text;

namespace WineCellar.Domain;

/// <summary>A wine-producing country in the shared origin list (all users).</summary>
public class Country
{
    public const int MaxNameLength = 100;

    public Guid Id { get; set; } = Guid.NewGuid();
    public string OwnerId { get; set; } = string.Empty;
    public string Name { get; private set; } = string.Empty;

    /// <summary>Folded name (see <see cref="OriginName.Fold"/>); unique over the shared list.</summary>
    public string NormalizedName { get; private set; } = string.Empty;

    public List<Region> Regions { get; } = [];

    public void Rename(string? name) => (Name, NormalizedName) = OriginName.Validate(name, "des Landes");

    /// <summary>Recomputes <see cref="NormalizedName"/> (after the folding rules changed).</summary>
    public void Renormalize() => NormalizedName = OriginName.Fold(Name);
}

/// <summary>
/// A wine region. Every region belongs to exactly one <see cref="Country"/> and may sit below another region
/// of the same country (Italien › Toskana › Bolgheri).
/// </summary>
public class Region
{
    public const int MaxNameLength = 100;

    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid CountryId { get; set; }
    public Country Country { get; set; } = null!;
    public string OwnerId { get; set; } = string.Empty;
    public string Name { get; private set; } = string.Empty;

    /// <summary>Folded name (see <see cref="OriginName.Fold"/>); unique per country, regardless of the hierarchy.</summary>
    public string NormalizedName { get; private set; } = string.Empty;

    /// <summary>Parent region in the same country; null = top level.</summary>
    public Guid? ParentRegionId { get; set; }
    public Region? Parent { get; set; }

    public void Rename(string? name) => (Name, NormalizedName) = OriginName.Validate(name, "der Region");

    /// <summary>Recomputes <see cref="NormalizedName"/> (after the folding rules changed).</summary>
    public void Renormalize() => NormalizedName = OriginName.Fold(Name);
}

/// <summary>
/// Alternative name of a country (<see cref="RegionId"/> null) or a region, e.g. "Tuscany" for "Toskana".
/// <see cref="CountryId"/> is the owning country in both cases, so names stay unique per country.
/// </summary>
public class OriginAlias
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string OwnerId { get; set; } = string.Empty;
    public Guid CountryId { get; set; }
    public Guid? RegionId { get; set; }
    public string Name { get; private set; } = string.Empty;
    public string NormalizedName { get; private set; } = string.Empty;

    public void SetName(string? name) => (Name, NormalizedName) = OriginName.Validate(name, "des Alias");
}

public static class OriginName
{
    /// <summary>Simple normalization (trim + upper case); used for grapes and racks.</summary>
    public static string Normalize(string name) => name.Trim().ToUpperInvariant();

    /// <summary>
    /// Comparison key for countries and regions: ignores case, accents, punctuation and extra spaces
    /// ("Côtes-du-Rhône" and "COTES DU RHONE" are the same).
    /// </summary>
    public static string Fold(string name)
    {
        var decomposed = name.Trim().Replace("ß", "ss").Replace("ẞ", "SS").Normalize(NormalizationForm.FormD);
        var sb = new StringBuilder(decomposed.Length);
        foreach (var ch in decomposed)
        {
            if (CharUnicodeInfo.GetUnicodeCategory(ch) == UnicodeCategory.NonSpacingMark) continue;
            if (char.IsLetterOrDigit(ch)) sb.Append(char.ToUpperInvariant(ch));
            else if (sb.Length > 0 && sb[^1] != ' ') sb.Append(' ');
        }
        return sb.ToString().Trim();
    }

    internal static (string Name, string Normalized) Validate(string? name, string what)
    {
        var trimmed = name?.Trim() ?? string.Empty;
        if (trimmed.Length == 0) throw new DomainException($"Der Name {what} darf nicht leer sein.");
        if (trimmed.Length > Country.MaxNameLength)
            throw new DomainException($"Der Name {what} darf höchstens {Country.MaxNameLength} Zeichen lang sein.");
        var folded = Fold(trimmed);
        if (folded.Length == 0) throw new DomainException($"Der Name {what} muss Buchstaben oder Ziffern enthalten.");
        return (trimmed, folded);
    }
}
