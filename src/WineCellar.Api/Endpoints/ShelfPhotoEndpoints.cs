using System.Globalization;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using WineCellar.Application;
using WineCellar.Application.Services;
using WineCellar.Domain;

namespace WineCellar.Api.Endpoints;

/// <summary>Shelf photos: quick label photos per rack slot, uploaded when the device is online again.</summary>
public static class ShelfPhotoEndpoints
{
    private const long MaxUploadBytes = 2 * StoredImage.MaxBytes + 1024 * 1024;

    public static IEndpointRouteBuilder MapShelfPhotoEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/shelf-photos").RequireAuthorization().WithTags("ShelfPhotos");

        group.MapGet("", async (ShelfPhotoService service, CancellationToken ct) =>
            TypedResults.Ok(await service.ListAsync(ct)));

        // Multipart: clientId, rackId, slots (JSON [{row, column}]), bottleCount, capturedAt (ISO), barcode,
        // front (required), back. Repeating an upload with the same clientId returns the existing entry.
        group.MapPost("", async (HttpRequest request, ShelfPhotoService service, CancellationToken ct) =>
            {
                if (!request.HasFormContentType) throw new DomainException("Bitte die Fotos als multipart/form-data senden.");
                var form = await request.ReadFormAsync(ct);
                var clientId = Guid.TryParse(form["clientId"], out var c) ? c : Guid.Empty;
                var rackId = Guid.TryParse(form["rackId"], out var r) ? r : Guid.Empty;
                var count = int.TryParse(form["bottleCount"], out var n) ? n : 1;
                DateTime? capturedAt = DateTime.TryParse(form["capturedAt"], CultureInfo.InvariantCulture,
                    DateTimeStyles.AdjustToUniversal | DateTimeStyles.AssumeUniversal, out var at) ? at : null;
                var photo = await service.UploadAsync(clientId, rackId, ParseSlots(form["slots"]), count,
                    await ReadAsync(form.Files.GetFile("front"), ct), await ReadAsync(form.Files.GetFile("back"), ct),
                    form["barcode"], capturedAt, ct);
                return TypedResults.Ok(photo);
            })
            .WithMetadata(new RequestSizeLimitAttribute(MaxUploadBytes))
            .DisableAntiforgery();

        // { ids }: starts the research for as many as today's limit allows.
        group.MapPost("research", async (StartShelfResearchRequest request, ShelfPhotoService service, CancellationToken ct) =>
            TypedResults.Ok(await service.StartResearchAsync(request.Ids, ct)));

        // { catalogWineId }: adds the bottles to that wine and places them into the photographed slots.
        group.MapPost("{id:guid}/assign", async (Guid id, AssignShelfPhotoRequest request, ShelfPhotoService service, CancellationToken ct) =>
            TypedResults.Ok(await service.AssignAsync(id, request, ct)));

        group.MapDelete("{id:guid}", async (Guid id, ShelfPhotoService service, CancellationToken ct) =>
        {
            await service.DiscardAsync(id, ct);
            return TypedResults.NoContent();
        });

        return app;
    }

    private static async Task<byte[]?> ReadAsync(IFormFile? file, CancellationToken ct)
    {
        if (file is null || file.Length == 0) return null;
        if (file.Length > StoredImage.MaxBytes) throw new DomainException("Das Bild ist größer als 10 MB.");
        using var stream = new MemoryStream();
        await file.CopyToAsync(stream, ct);
        return stream.ToArray();
    }

    private static IReadOnlyList<ShelfSlotDto>? ParseSlots(string? json)
    {
        if (string.IsNullOrWhiteSpace(json)) return null;
        try
        {
            return JsonSerializer.Deserialize<List<ShelfSlotDto>>(json, JsonSerializerOptions.Web);
        }
        catch (JsonException)
        {
            throw new DomainException("Die Fächer konnten nicht gelesen werden.");
        }
    }
}
