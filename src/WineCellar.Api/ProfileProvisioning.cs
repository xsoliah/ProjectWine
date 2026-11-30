using System.Collections.Concurrent;
using System.Security.Claims;
using WineCellar.Application.Services;

namespace WineCellar.Api;

/// <summary>
/// Makes sure every active user has a social profile (display name), so that others can find them. The profile is
/// created on the first authenticated API call after the deployment or registration; the check is remembered per
/// process, so it costs one query per user. The e-mail address only seeds the first display name.
/// </summary>
public static class ProfileProvisioning
{
    private static readonly ConcurrentDictionary<string, bool> Known = new();

    public static IApplicationBuilder UseProfileProvisioning(this IApplicationBuilder app) =>
        app.Use(async (context, next) =>
        {
            if (context.User.Identity?.IsAuthenticated == true &&
                context.Request.Path.StartsWithSegments("/api") &&
                context.User.FindFirstValue(ClaimTypes.NameIdentifier) is { } userId &&
                !Known.ContainsKey(userId))
            {
                try
                {
                    var profiles = context.RequestServices.GetRequiredService<ProfileService>();
                    var seed = context.User.FindFirstValue(ClaimTypes.Email) ?? context.User.Identity.Name;
                    await profiles.EnsureAsync(userId, seed, context.RequestAborted);
                    Known[userId] = true;
                }
                catch (Exception ex) when (ex is not OperationCanceledException)
                {
                    // Never block a request because of the social profile; it is retried on the next call.
                    context.RequestServices.GetRequiredService<ILoggerFactory>()
                        .CreateLogger("ProfileProvisioning").LogWarning(ex, "Could not create the profile of a user.");
                }
            }
            await next();
        });
}
