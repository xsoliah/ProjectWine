namespace WineCellar.Application.Pairing;

public sealed record PairingStatusDto(bool Available);

public sealed record DishSuggestionDto(string Title, string Reason);

public sealed record DishSuggestionsDto(IReadOnlyList<DishSuggestionDto> Items);

public sealed record WineSuggestionDto(Guid WineId, string Name, int? Vintage, string? Producer, string Reason);

/// <summary><see cref="Note"/> explains an empty list (empty cellar, nothing suitable).</summary>
public sealed record WineSuggestionsDto(IReadOnlyList<WineSuggestionDto> Items, string? Note);

public sealed record MealRequest(string? Meal);
