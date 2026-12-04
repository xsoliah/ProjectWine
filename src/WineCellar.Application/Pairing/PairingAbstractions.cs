using WineCellar.Domain;

namespace WineCellar.Application.Pairing;

/// <summary>A grape of a wine as handed to the pairing agent.</summary>
public sealed record PairingGrape(string Name, int? Percent);

/// <summary>
/// The only wine data that leaves the server for a pairing request. Deliberately without notes, barcode, price,
/// images and storage locations (see design.md, decision 3).
/// </summary>
public sealed record PairingWine(
    Guid Id,
    string Name,
    int? Vintage,
    string? Producer,
    WineType Type,
    IReadOnlyList<PairingGrape> Grapes,
    string? Country,
    string? Region,
    int? DrinkFrom,
    int? DrinkUntil,
    int Quantity)
{
    /// <summary>Maps a wine (with grapes, country and region loaded) to the allowed fields.</summary>
    public static PairingWine From(Wine wine) => new(
        wine.Id,
        wine.Catalog.Name,
        wine.Catalog.Vintage,
        wine.Catalog.Producer,
        wine.Catalog.Type,
        wine.Catalog.Grapes.OrderBy(g => g.Position).Select(g => new PairingGrape(g.GrapeVariety.Name, g.Percent)).ToList(),
        wine.Catalog.Country?.Name,
        wine.Catalog.Region?.Name,
        wine.Catalog.DrinkFrom,
        wine.Catalog.DrinkUntil,
        wine.Quantity);
}

/// <summary>One suggestion of the agent: a dish (title) or a wine (<see cref="WineId"/> set), with a short reason.</summary>
public sealed record PairingItem(string Title, string Reason, Guid? WineId);

public sealed record PairingResult(IReadOnlyList<PairingItem> Items, string? Note);

/// <summary>Suggests food for a wine and wines for a meal (implemented with Claude in Infrastructure).</summary>
public interface IFoodPairingAgent
{
    /// <summary>Up to <see cref="PairingLimits.Dishes"/> dishes that go with the wine.</summary>
    /// <exception cref="PairingUnavailableException">The request failed or the answer was unusable.</exception>
    Task<PairingResult> SuggestDishesAsync(PairingWine wine, CancellationToken ct);

    /// <summary>Up to <see cref="PairingLimits.Wines"/> wines from <paramref name="cellar"/> that go with the meal.</summary>
    /// <exception cref="PairingUnavailableException">The request failed or the answer was unusable.</exception>
    Task<PairingResult> SuggestWinesAsync(string meal, IReadOnlyList<PairingWine> cellar, CancellationToken ct);
}

public static class PairingLimits
{
    public const int Dishes = 5;
    public const int Wines = 3;
    public const int MaxMealLength = 300;
}

/// <summary>The AI service failed or answered with something unusable; no list is made up (maps to 502).</summary>
public class PairingUnavailableException(string message, Exception? inner = null) : Exception(message, inner);
