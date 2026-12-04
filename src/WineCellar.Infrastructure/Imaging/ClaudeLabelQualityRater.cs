using System.Text.Json;
using System.Text.RegularExpressions;
using Anthropic;
using Anthropic.Models.Beta.Messages;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using SkiaSharp;
using WineCellar.Application;
using WineCellar.Domain;
using WineCellar.Infrastructure.Research;

namespace WineCellar.Infrastructure.Imaging;

/// <summary>
/// Rates how good a prepared label image is (sharpness, resolution, crop, glare) with one Claude vision request.
/// Returns null when the model is unavailable or answers unusably; the caller then keeps the current label.
/// </summary>
public partial class ClaudeLabelQualityRater(IOptions<AnthropicOptions> options, ILogger<ClaudeLabelQualityRater> logger) : ILabelQualityRater
{
    internal const string Instruction =
        "Rate the quality of this wine label photo for display in a wine catalog, from 0 (unusable) to 100 (perfect). " +
        "Consider sharpness, resolution, how completely and straight the label is cropped, glare and reflections, and lighting. " +
        "Answer only with JSON: {\"score\": <integer 0-100>}";

    private readonly AnthropicClient _client = new()
    {
        ApiKey = options.Value.ApiKey,
        MaxRetries = 1,
        Timeout = TimeSpan.FromSeconds(30),
    };

    public async Task<int?> RateAsync(byte[] image, string contentType, CancellationToken ct)
    {
        if (!TryGetSize(image, out var width, out var height)) return null;
        try
        {
            var response = await _client.Beta.Messages.Create(new MessageCreateParams
            {
                Model = options.Value.Model,
                MaxTokens = 50,
                Messages =
                [
                    new BetaUserMessageParam
                    {
                        Content = new List<BetaContentBlockParam>
                        {
                            new BetaImageBlockParam
                            {
                                Source = new BetaBase64ImageSource
                                {
                                    Data = Convert.ToBase64String(image),
                                    MediaType = contentType switch
                                    {
                                        "image/png" => MediaType.ImagePng,
                                        "image/webp" => MediaType.ImageWebP,
                                        _ => MediaType.ImageJpeg,
                                    },
                                },
                            },
                            new BetaTextBlockParam { Text = Instruction },
                        },
                    },
                ],
            }, cancellationToken: ct);

            var text = response.Content
                .Select(b => b.Json)
                .Where(j => j.TryGetProperty("type", out var t) && t.GetString() == "text")
                .Select(j => j.TryGetProperty("text", out var t) ? t.GetString() : null)
                .LastOrDefault(t => !string.IsNullOrWhiteSpace(t));
            return ReadScore(text) is { } score ? LabelQuality.Apply(score, width, height) : null;
        }
        catch (Exception ex) when (ex is not OperationCanceledException || !ct.IsCancellationRequested)
        {
            logger.LogWarning(ex, "Label rating failed; the current label is kept");
            return null;
        }
    }

    /// <summary>Reads {"score": n} (also inside a code fence or surrounding text); null when unusable.</summary>
    public static int? ReadScore(string? text)
    {
        if (string.IsNullOrWhiteSpace(text)) return null;
        var match = JsonObject().Match(text);
        if (!match.Success) return null;
        try
        {
            using var doc = JsonDocument.Parse(match.Value);
            return doc.RootElement.TryGetProperty("score", out var s) && s.ValueKind == JsonValueKind.Number && s.TryGetDouble(out var v)
                ? LabelQuality.Clamp((int)Math.Round(v))
                : null;
        }
        catch (JsonException)
        {
            return null;
        }
    }

    private static bool TryGetSize(byte[] image, out int width, out int height)
    {
        using var codec = SKCodec.Create(new MemoryStream(image));
        width = codec?.Info.Width ?? 0;
        height = codec?.Info.Height ?? 0;
        return codec is not null;
    }

    [GeneratedRegex(@"\{[^{}]*\}")]
    private static partial Regex JsonObject();
}
