using WineCellar.Application;
using WineCellar.Application.Services;

namespace WineCellar.Api.Endpoints;

public static class CatalogEndpoints
{
    public static IEndpointRouteBuilder MapCatalogEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/catalog").RequireAuthorization().WithTags("Catalog");

        // Fuzzy search over the shared catalog; the user's own wines come first.
        group.MapGet("search", async (string? q, string? barcode, CatalogService catalog, CancellationToken ct) =>
            TypedResults.Ok(await catalog.SearchAsync(q, barcode, ct)));

        group.MapGet("{id:guid}", async (Guid id, CatalogService catalog, CancellationToken ct) =>
            TypedResults.Ok(await catalog.GetAsync(id, ct)));

        // Adds bottles of a catalog wine to the user's cellar (or to the existing entry).
        group.MapPost("{id:guid}/cellar", async (Guid id, AddToCellarRequest request, CatalogService catalog, CancellationToken ct) =>
        {
            var wine = await catalog.AddToCellarAsync(id, request, ct);
            return TypedResults.Created($"/api/wines/{wine.Id}", wine);
        });

        return app;
    }
}
