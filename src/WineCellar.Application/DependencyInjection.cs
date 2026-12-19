using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using WineCellar.Application.Services;

namespace WineCellar.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.TryAddSingleton(TimeProvider.System);
        services.AddScoped<FeedPublisher>();
        services.AddScoped<IFriendAccess, FriendAccess>();
        services.AddScoped<ProfileService>();
        services.AddScoped<FriendService>();
        services.AddScoped<FeedService>();
        services.AddScoped<FriendCellarService>();
        services.AddScoped<AccountCleanupService>();
        services.AddScoped<CatalogService>();
        services.AddScoped<WineService>();
        services.AddScoped<ArchiveService>();
        services.AddScoped<TastingService>();
        services.AddScoped<WatchlistService>();
        services.AddScoped<OriginService>();
        services.AddScoped<GrapeService>();
        services.AddScoped<StatisticsService>();
        services.AddScoped<RackService>();
        services.AddScoped<CellarRoomService>();
        services.AddScoped<PlacementSuggestionService>();
        services.AddScoped<ImageService>();
        services.AddScoped<LabelJudge>(sp => new LabelJudge(sp.GetService<ILabelQualityRater>()));
        services.AddScoped<LabelImageService>();
        services.AddScoped<BackImageService>();
        services.AddScoped<CaptureService>();
        services.AddScoped<ShelfPhotoService>();
        services.AddScoped<BottleShapeService>();
        services.AddScoped<DrinkingCurveService>();
        services.AddScoped<PairingService>();
        services.AddScoped<Capture.BottleAnalyzer>();
        services.AddScoped<Capture.CaptureProcessor>();
        return services;
    }
}
