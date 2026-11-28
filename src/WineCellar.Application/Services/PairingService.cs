using Microsoft.EntityFrameworkCore;
using WineCellar.Application.Pairing;
using WineCellar.Domain;

namespace WineCellar.Application.Services;

/// <summary>
/// Food pairing for the signed-in user. The cellar is always loaded here (scoped to the user), never taken from the
/// client, and only the allowed fields (<see cref="PairingWine"/>) reach the agent. Nothing is stored.
/// </summary>
public class PairingService(IAppDbContext db, ICurrentUser user, IFoodPairingAgent? agent = null)
{
    public const string NotConfiguredMessage = "Die Essensvorschläge sind nicht eingerichtet (kein API-Schlüssel hinterlegt).";
    public const string EmptyCellarNote = "Dein Keller ist leer.";
    public const string NothingSuitableNote = "Im Keller wurde kein gut passender Wein gefunden.";

    public PairingStatusDto Status() => new(agent is not null);

    public async Task<DishSuggestionsDto> DishesForWineAsync(Guid wineId, CancellationToken ct = default)
    {
        var wine = await db.Wines.AsNoTracking()
            .Include(w => w.Country).Include(w => w.Region)
            .Include(w => w.Grapes).ThenInclude(g => g.GrapeVariety)
            .FirstOrDefaultAsync(w => w.Id == wineId && w.OwnerId == user.UserId, ct)
            ?? throw new NotFoundException("Wein nicht gefunden.");

        var result = await RequireAgent().SuggestDishesAsync(PairingWine.From(wine), ct);
        return new DishSuggestionsDto(result.Items
            .Take(PairingLimits.Dishes)
            .Select(i => new DishSuggestionDto(i.Title, i.Reason)).ToList());
    }

    public async Task<WineSuggestionsDto> WinesForMealAsync(string? meal, CancellationToken ct = default)
    {
        var text = meal?.Trim() ?? string.Empty;
        if (text.Length == 0) throw new DomainException("Bitte ein Essen eingeben.");
        if (text.Length > PairingLimits.MaxMealLength)
            throw new DomainException($"Das Essen darf höchstens {PairingLimits.MaxMealLength} Zeichen lang sein.");
        var pairing = RequireAgent();

        var wines = await db.Wines.AsNoTracking()
            .Include(w => w.Country).Include(w => w.Region)
            .Include(w => w.Grapes).ThenInclude(g => g.GrapeVariety)
            .Where(w => w.OwnerId == user.UserId && w.Quantity > 0)
            .OrderBy(w => w.Name)
            .ToListAsync(ct);
        if (wines.Count == 0) return new WineSuggestionsDto([], EmptyCellarNote);

        var cellar = wines.Select(PairingWine.From).ToList();
        var result = await pairing.SuggestWinesAsync(text, cellar, ct);

        var byId = cellar.ToDictionary(w => w.Id);
        var items = result.Items
            .Where(i => i.WineId is { } id && byId.ContainsKey(id))
            .Take(PairingLimits.Wines)
            .Select(i =>
            {
                var w = byId[i.WineId!.Value];
                return new WineSuggestionDto(w.Id, w.Name, w.Vintage, w.Producer, i.Reason);
            })
            .ToList();
        return new WineSuggestionsDto(items, items.Count == 0 ? result.Note ?? NothingSuitableNote : null);
    }

    private IFoodPairingAgent RequireAgent() => agent ?? throw new ConflictException(NotConfiguredMessage);
}
