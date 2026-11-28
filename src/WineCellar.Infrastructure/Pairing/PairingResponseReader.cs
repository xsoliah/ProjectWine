using System.Text.Json;
using WineCellar.Application.Pairing;

namespace WineCellar.Infrastructure.Pairing;

/// <summary>
/// Turns the text of Claude's answer into a <see cref="PairingResult"/>. Enforces the upper limit and, for the
/// wine search, drops every entry whose <c>wineId</c> is not in the list that was sent; an unusable answer is an
/// error, never an invented list.
/// </summary>
public static class PairingResponseReader
{
    /// <param name="allowedWineIds">null for dishes (a wineId is ignored); the ids of the sent cellar for the wine search.</param>
    public static PairingResult Read(string? text, int maxItems, ISet<Guid>? allowedWineIds)
    {
        if (string.IsNullOrWhiteSpace(text))
            throw new PairingUnavailableException("Der KI-Dienst hat keine verwertbare Antwort geliefert.");

        JsonElement root;
        try
        {
            // The model may wrap the JSON in a code fence or a sentence: take the outer object.
            var start = text.IndexOf('{');
            var end = text.LastIndexOf('}');
            if (start < 0 || end <= start) throw new JsonException("no JSON object");
            root = JsonDocument.Parse(text[start..(end + 1)]).RootElement;
        }
        catch (JsonException ex)
        {
            throw new PairingUnavailableException("Die Antwort des KI-Dienstes war kein gültiges JSON.", ex);
        }

        if (root.ValueKind != JsonValueKind.Object || !root.TryGetProperty("items", out var itemsElement)
            || itemsElement.ValueKind != JsonValueKind.Array)
            throw new PairingUnavailableException("Die Antwort des KI-Dienstes hatte nicht das erwartete Format.");

        var items = new List<PairingItem>();
        foreach (var element in itemsElement.EnumerateArray())
        {
            if (element.ValueKind != JsonValueKind.Object) continue;
            var title = Str(element, "title");
            var reason = Str(element, "reason");
            if (title is null || reason is null) continue;

            Guid? wineId = null;
            if (allowedWineIds is not null)
            {
                if (!Guid.TryParse(Str(element, "wineId"), out var id) || !allowedWineIds.Contains(id)) continue;
                if (items.Any(i => i.WineId == id)) continue;
                wineId = id;
            }

            items.Add(new PairingItem(title, reason, wineId));
            if (items.Count == maxItems) break;
        }

        return new PairingResult(items, Str(root, "note"));
    }

    private static string? Str(JsonElement obj, string name)
    {
        if (!obj.TryGetProperty(name, out var e) || e.ValueKind != JsonValueKind.String) return null;
        var s = e.GetString()?.Trim();
        return string.IsNullOrEmpty(s) ? null : s;
    }
}
