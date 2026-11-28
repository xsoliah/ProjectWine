using WineCellar.Application;
using WineCellar.Application.Services;

namespace WineCellar.Api.Endpoints;

public static class OriginEndpoints
{
    public static IEndpointRouteBuilder MapOriginEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/origins").RequireAuthorization().WithTags("Origins");

        // Countries with their regions (flat, with parent links), aliases and how many wines use them.
        group.MapGet("", async (OriginService origins, CancellationToken ct) =>
            TypedResults.Ok(await origins.ListAsync(ct)));

        // What saving a wine with these names would do (reuse / suggest / create). Creates nothing.
        group.MapPost("resolve", async (ResolveOriginRequest request, OriginService origins, CancellationToken ct) =>
            TypedResults.Ok(await origins.ResolveAsync(request, ct)));

        group.MapPost("countries", async (SaveOriginRequest request, OriginService origins, CancellationToken ct) =>
        {
            var country = await origins.CreateCountryAsync(request, ct);
            return TypedResults.Created($"/api/origins/countries/{country.Id}", country);
        });

        group.MapPut("countries/{id:guid}", async (Guid id, SaveOriginRequest request, OriginService origins, CancellationToken ct) =>
            TypedResults.Ok(await origins.RenameCountryAsync(id, request, ct)));

        group.MapDelete("countries/{id:guid}", async (Guid id, OriginService origins, CancellationToken ct) =>
        {
            await origins.DeleteCountryAsync(id, ct);
            return TypedResults.NoContent();
        });

        // Moves all wines and regions of {id} to {targetId} and deletes {id}.
        group.MapPost("countries/{id:guid}/merge-into/{targetId:guid}", async (Guid id, Guid targetId, OriginService origins, CancellationToken ct) =>
            TypedResults.Ok(await origins.MergeCountryAsync(id, targetId, ct)));

        group.MapPost("countries/{id:guid}/aliases", async (Guid id, SaveOriginRequest request, OriginService origins, CancellationToken ct) =>
            TypedResults.Ok(await origins.AddCountryAliasAsync(id, request, ct)));

        group.MapPost("countries/{countryId:guid}/regions", async (Guid countryId, SaveRegionRequest request, OriginService origins, CancellationToken ct) =>
        {
            var region = await origins.CreateRegionAsync(countryId, new SaveOriginRequest(request.Name), request.ParentRegionId, ct);
            return TypedResults.Created($"/api/origins/regions/{region.Id}", region);
        });

        group.MapPut("regions/{id:guid}", async (Guid id, SaveOriginRequest request, OriginService origins, CancellationToken ct) =>
            TypedResults.Ok(await origins.RenameRegionAsync(id, request, ct)));

        // Moves the region below another region of the same country (null = top level).
        group.MapPut("regions/{id:guid}/parent", async (Guid id, SetParentRequest request, OriginService origins, CancellationToken ct) =>
            TypedResults.Ok(await origins.SetParentAsync(id, request.ParentRegionId, ct)));

        group.MapDelete("regions/{id:guid}", async (Guid id, OriginService origins, CancellationToken ct) =>
        {
            await origins.DeleteRegionAsync(id, ct);
            return TypedResults.NoContent();
        });

        group.MapPost("regions/{id:guid}/merge-into/{targetId:guid}", async (Guid id, Guid targetId, OriginService origins, CancellationToken ct) =>
            TypedResults.Ok(await origins.MergeRegionAsync(id, targetId, ct)));

        group.MapPost("regions/{id:guid}/aliases", async (Guid id, SaveOriginRequest request, OriginService origins, CancellationToken ct) =>
            TypedResults.Ok(await origins.AddRegionAliasAsync(id, request, ct)));

        group.MapDelete("aliases/{id:guid}", async (Guid id, OriginService origins, CancellationToken ct) =>
        {
            await origins.DeleteAliasAsync(id, ct);
            return TypedResults.NoContent();
        });

        return app;
    }
}
