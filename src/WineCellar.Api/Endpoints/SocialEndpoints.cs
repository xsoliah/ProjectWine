using Microsoft.AspNetCore.Mvc;
using WineCellar.Application;
using WineCellar.Application.Services;

namespace WineCellar.Api.Endpoints;

/// <summary>
/// Friends and the feed. Data of other users is only readable (GET) and always passes the friendship check
/// (<see cref="IFriendAccess"/>); everything else answers "not found".
/// </summary>
public static class SocialEndpoints
{
    public static IEndpointRouteBuilder MapSocialEndpoints(this IEndpointRouteBuilder app)
    {
        // ----- Own profile and search -----
        var profile = app.MapGroup("/api/profile").RequireAuthorization().WithTags("Social");

        profile.MapGet("", async (ProfileService service, CancellationToken ct) =>
            TypedResults.Ok(await service.GetAsync(ct)));

        profile.MapPut("", async (UpdateProfileRequest request, ProfileService service, CancellationToken ct) =>
            TypedResults.Ok(await service.UpdateAsync(request, ct)));

        var users = app.MapGroup("/api/users").RequireAuthorization().WithTags("Social");

        // Display names only (at least 2 characters, at most 20 hits); the e-mail address is not searchable.
        users.MapGet("search", async ([FromQuery] string? q, ProfileService service, CancellationToken ct) =>
            TypedResults.Ok(await service.SearchAsync(q, ct)));

        // Graded by relation: strangers see name and relation only.
        users.MapGet("{id}", async (string id, FriendCellarService service, CancellationToken ct) =>
            TypedResults.Ok(await service.GetUserAsync(id, ct)));

        // ----- Friends and requests -----
        var friends = app.MapGroup("/api/friends").RequireAuthorization().WithTags("Social");

        friends.MapGet("", async (FriendService service, CancellationToken ct) =>
            TypedResults.Ok(await service.ListAsync(ct)));

        friends.MapGet("requests", async (FriendService service, CancellationToken ct) =>
            TypedResults.Ok(await service.RequestsAsync(ct)));

        friends.MapPost("requests", async (SendFriendRequestRequest request, FriendService service, CancellationToken ct) =>
            TypedResults.Ok(await service.SendRequestAsync(request.UserId, ct)));

        friends.MapPost("requests/{id:guid}/accept", async (Guid id, FriendService service, CancellationToken ct) =>
        {
            await service.AcceptAsync(id, ct);
            return TypedResults.NoContent();
        });

        friends.MapPost("requests/{id:guid}/decline", async (Guid id, FriendService service, CancellationToken ct) =>
        {
            await service.DeclineAsync(id, ct);
            return TypedResults.NoContent();
        });

        // The sender withdraws an open request.
        friends.MapDelete("requests/{id:guid}", async (Guid id, FriendService service, CancellationToken ct) =>
        {
            await service.WithdrawAsync(id, ct);
            return TypedResults.NoContent();
        });

        // Ends a friendship for both sides.
        friends.MapDelete("{userId}", async (string userId, FriendService service, CancellationToken ct) =>
        {
            await service.RemoveFriendAsync(userId, ct);
            return TypedResults.NoContent();
        });

        // ----- Friend's cellar (read only) -----
        friends.MapGet("{userId}/cellar", async (string userId, FriendCellarService service, CancellationToken ct) =>
            TypedResults.Ok(await service.GetCellarAsync(userId, ct)));

        friends.MapGet("{userId}/racks/{rackId:guid}", async (string userId, Guid rackId, FriendCellarService service, CancellationToken ct) =>
            TypedResults.Ok(await service.GetRackAsync(userId, rackId, ct)));

        friends.MapGet("{userId}/wines", async (string userId, FriendCellarService service, CancellationToken ct) =>
            TypedResults.Ok(await service.ListWinesAsync(userId, ct)));

        friends.MapGet("{userId}/wines/{wineId:guid}", async (string userId, Guid wineId, FriendCellarService service, CancellationToken ct) =>
            TypedResults.Ok(await service.GetWineAsync(userId, wineId, ct)));

        // Images of a friend's wine (label, back, bottle); owner and friendship are checked, then the image is served.
        friends.MapGet("{userId}/wines/{wineId:guid}/images/{kind}",
            async (string userId, Guid wineId, string kind, FriendCellarService service, HttpContext http, CancellationToken ct) =>
            {
                if (!Enum.TryParse<FriendImageKind>(kind, ignoreCase: true, out var imageKind) || !Enum.IsDefined(imageKind))
                    throw new NotFoundException("Bild nicht gefunden.");
                var image = await service.GetWineImageAsync(userId, wineId, imageKind, ct);
                http.Response.Headers.CacheControl = "private, max-age=3600";
                return TypedResults.File(image.Data, image.ContentType);
            });

        // Label image of an activity in the feed.
        friends.MapGet("{userId}/events/{eventId:guid}/image",
            async (string userId, Guid eventId, FeedService service, HttpContext http, CancellationToken ct) =>
            {
                var image = await service.GetEventImageAsync(userId, eventId, ct);
                http.Response.Headers.CacheControl = "private, max-age=3600";
                return TypedResults.File(image.Data, image.ContentType);
            });

        // ----- Feed -----
        // 20 entries, newest first; "before"/"beforeId" is the cursor from the previous page.
        app.MapGet("/api/feed", async ([FromQuery] DateTime? before, [FromQuery] Guid? beforeId, FeedService service, CancellationToken ct) =>
                TypedResults.Ok(await service.GetAsync(before, beforeId, ct)))
            .RequireAuthorization()
            .WithTags("Social");

        return app;
    }
}
