using WineCellar.Application.Pairing;
using WineCellar.Domain;

namespace WineCellar.Specs.Support;

/// <summary>
/// Stands in for Claude: remembers what it was sent and answers deterministically
/// (dishes: two fixed ones; wines: the red wines of the sent cellar for a "Rotwein" meal, otherwise nothing suitable).
/// </summary>
public sealed class FakePairingAgent : IFoodPairingAgent
{
    public int Calls { get; private set; }
    public PairingWine? LastWine { get; private set; }
    public IReadOnlyList<PairingWine>? LastCellar { get; private set; }

    /// <summary>When set, the next call fails like an unreachable AI service.</summary>
    public bool Fail { get; set; }

    public Task<PairingResult> SuggestDishesAsync(PairingWine wine, CancellationToken ct)
    {
        Calls++;
        LastWine = wine;
        ThrowIfFailing();
        return Task.FromResult(new PairingResult(
            [
                new PairingItem("Gebratene Ente", $"Passt zu {wine.Name}.", null),
                new PairingItem("Pilzrisotto", "Erdige Aromen harmonieren.", null),
            ], null));
    }

    public Task<PairingResult> SuggestWinesAsync(string meal, IReadOnlyList<PairingWine> cellar, CancellationToken ct)
    {
        Calls++;
        LastCellar = cellar;
        ThrowIfFailing();
        var matches = meal.Contains("Rotwein", StringComparison.OrdinalIgnoreCase)
            ? cellar.Where(w => w.Type == WineType.Red).Select(w => new PairingItem(w.Name, $"{w.Name} passt zu {meal}.", w.Id)).ToList()
            : [];
        return Task.FromResult(new PairingResult(matches, null));
    }

    private void ThrowIfFailing()
    {
        if (Fail) throw new PairingUnavailableException("Der KI-Dienst ist nicht erreichbar.");
    }
}
