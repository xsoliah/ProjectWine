using WineCellar.Application.Pairing;
using WineCellar.Application.Services;

namespace WineCellar.Api.Endpoints;

public static class PairingEndpoints
{
    public static IEndpointRouteBuilder MapPairingEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api").RequireAuthorization().WithTags("Pairing");

        // GET /api/food-pairing/status: lets the client show a hint instead of trying a request that must fail.
        group.MapGet("/food-pairing/status", (PairingService pairing) => TypedResults.Ok(pairing.Status()));

        // POST /api/wines/{id}/food-pairings: dishes for one wine (409 without API key, 404 for unknown/foreign wine).
        group.MapPost("/wines/{id:guid}/food-pairings", async (Guid id, PairingService pairing, CancellationToken ct) =>
            TypedResults.Ok(await pairing.DishesForWineAsync(id, ct)));

        // POST /api/food-pairings/wine-for-meal { "meal": "..." }: wines from the user's own cellar.
        group.MapPost("/food-pairings/wine-for-meal", async (MealRequest request, PairingService pairing, CancellationToken ct) =>
            TypedResults.Ok(await pairing.WinesForMealAsync(request.Meal, ct)));

        return app;
    }
}
