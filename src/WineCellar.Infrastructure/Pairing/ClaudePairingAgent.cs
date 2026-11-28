using Anthropic;
using Anthropic.Exceptions;
using Anthropic.Models.Beta.Messages;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using WineCellar.Application.Pairing;
using WineCellar.Infrastructure.Research;

namespace WineCellar.Infrastructure.Pairing;

/// <summary>
/// Food pairing with Claude: one plain text request, no tools, no thinking, no images. The JSON shape is described
/// in the prompt and checked by <see cref="PairingResponseReader"/>. Registered only when an API key is configured.
/// </summary>
public class ClaudePairingAgent(IOptions<AnthropicOptions> options, ILogger<ClaudePairingAgent> logger) : IFoodPairingAgent
{
    private const int MaxTokens = 1500;

    private readonly AnthropicClient _client = new()
    {
        ApiKey = options.Value.ApiKey,
        // The user triggers the request and can retry; no automatic retries.
        MaxRetries = 0,
        Timeout = TimeSpan.FromSeconds(60),
    };

    public async Task<PairingResult> SuggestDishesAsync(PairingWine wine, CancellationToken ct)
    {
        var text = await AskAsync(PairingPrompt.DishesInstruction(wine), ct);
        return PairingResponseReader.Read(text, PairingLimits.Dishes, allowedWineIds: null);
    }

    public async Task<PairingResult> SuggestWinesAsync(string meal, IReadOnlyList<PairingWine> cellar, CancellationToken ct)
    {
        var text = await AskAsync(PairingPrompt.WinesInstruction(meal, cellar), ct);
        return PairingResponseReader.Read(text, PairingLimits.Wines, cellar.Select(w => w.Id).ToHashSet());
    }

    private async Task<string?> AskAsync(string instruction, CancellationToken ct)
    {
        BetaMessage response;
        var content = new List<BetaContentBlockParam> { new BetaTextBlockParam { Text = instruction } };
        try
        {
            response = await _client.Beta.Messages.Create(new MessageCreateParams
            {
                Model = options.Value.Model,
                MaxTokens = MaxTokens,
                System = PairingPrompt.System,
                Messages = [new BetaUserMessageParam { Content = content }],
            }, cancellationToken: ct);
        }
        catch (AnthropicRateLimitException ex)
        {
            throw new PairingUnavailableException("Der KI-Dienst ist gerade ausgelastet. Bitte später erneut versuchen.", ex);
        }
        catch (AnthropicApiException ex)
        {
            logger.LogError(ex, "Claude pairing request failed ({Status})", (int?)ex.StatusCode);
            throw new PairingUnavailableException("Der KI-Dienst ist nicht erreichbar oder hat die Anfrage abgelehnt.", ex);
        }
        catch (HttpRequestException ex)
        {
            throw new PairingUnavailableException("Keine Verbindung zum KI-Dienst.", ex);
        }
        catch (TaskCanceledException ex) when (!ct.IsCancellationRequested)
        {
            throw new PairingUnavailableException("Der KI-Dienst hat nicht rechtzeitig geantwortet.", ex);
        }

        var stop = response.StopReason?.Raw() ?? "unknown";
        logger.LogInformation("Claude pairing: stop={Stop}, model={Model}, in={In}, out={Out}",
            stop, response.Model, response.Usage.InputTokens, response.Usage.OutputTokens);
        if (stop == "refusal")
            throw new PairingUnavailableException("Der KI-Dienst hat diese Anfrage abgelehnt.");

        return response.Content
            .Select(b => b.Json)
            .Where(j => j.TryGetProperty("type", out var t) && t.GetString() == "text")
            .Select(j => j.TryGetProperty("text", out var t) ? t.GetString() : null)
            .LastOrDefault(t => !string.IsNullOrWhiteSpace(t));
    }
}
