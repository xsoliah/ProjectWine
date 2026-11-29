using Microsoft.AspNetCore.Mvc;
using WineCellar.Application;
using WineCellar.Application.Services;

namespace WineCellar.Api.Endpoints;

/// <summary>The tasting book: wines tasted at tastings, independent of cellar and archive.</summary>
public static class TastingEndpoints
{
    public static IEndpointRouteBuilder MapTastingEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/tastings").RequireAuthorization().WithTags("Tastings");

        // Newest first (by the time of the tasting).
        group.MapGet("", async (TastingService service, CancellationToken ct) =>
            TypedResults.Ok(await service.ListAsync(ct)));

        // Typo-tolerant suggestions from own tastings, cellar and archive; at most 8, best first.
        group.MapGet("suggestions", async ([FromQuery] string? q, TastingService service, CancellationToken ct) =>
            TypedResults.Ok(await service.SuggestAsync(q, ct)));

        // "Search with AI": identifies the wine behind typed text on the web; counts towards the daily research limit.
        group.MapPost("lookup", async (TastingLookupRequest request, TastingService service, CancellationToken ct) =>
            TypedResults.Ok(await service.LookupAsync(request.Text, ct)));

        group.MapGet("{id:guid}", async (Guid id, TastingService service, CancellationToken ct) =>
            TypedResults.Ok(await service.GetAsync(id, ct)));

        // With fromCaptureId a finished photo draft (target "tasting") is taken over and removed.
        group.MapPost("", async (SaveTastingRequest request, TastingService service, CancellationToken ct) =>
        {
            var tasting = await service.CreateAsync(request, ct);
            return TypedResults.Created($"/api/tastings/{tasting.Id}", tasting);
        });

        group.MapPut("{id:guid}", async (Guid id, SaveTastingRequest request, TastingService service, CancellationToken ct) =>
            TypedResults.Ok(await service.UpdateAsync(id, request, ct)));

        group.MapDelete("{id:guid}", async (Guid id, TastingService service, CancellationToken ct) =>
        {
            await service.DeleteAsync(id, ct);
            return TypedResults.NoContent();
        });

        return app;
    }
}
