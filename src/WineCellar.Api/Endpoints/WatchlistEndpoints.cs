using WineCellar.Application;
using WineCellar.Application.Services;

namespace WineCellar.Api.Endpoints;

/// <summary>The watchlist ("Merkliste"): catalog wines the user wants to remember; private to the user.</summary>
public static class WatchlistEndpoints
{
    public static IEndpointRouteBuilder MapWatchlistEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/watchlist").RequireAuthorization().WithTags("Watchlist");

        // Newest first.
        group.MapGet("", async (WatchlistService service, CancellationToken ct) =>
            TypedResults.Ok(await service.ListAsync(ct)));

        // { catalogWineId } or { wine } (new master data); with fromCaptureId a finished photo draft is taken over.
        // 409 when the wine is already on the list.
        group.MapPost("", async (AddToWatchlistRequest request, WatchlistService service, CancellationToken ct) =>
        {
            var entry = await service.AddAsync(request, ct);
            return TypedResults.Created($"/api/watchlist/{entry.Id}", entry);
        });

        group.MapPatch("{id:guid}", async (Guid id, UpdateWatchlistNoteRequest request, WatchlistService service, CancellationToken ct) =>
            TypedResults.Ok(await service.UpdateNoteAsync(id, request, ct)));

        group.MapDelete("{id:guid}", async (Guid id, WatchlistService service, CancellationToken ct) =>
        {
            await service.RemoveAsync(id, ct);
            return TypedResults.NoContent();
        });

        return app;
    }
}
