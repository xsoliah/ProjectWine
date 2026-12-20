// Entwicklungswerkzeug (nicht Teil der ausgelieferten Anwendung): beschafft Etikettenbilder für den Grundbestand.
//
//   dotnet run --project tools/seed-labels -- search [--only <wein-id>] [--limit <n>]
//       Sucht je Wein ohne Bild ein Foto auf Wikimedia Commons. Nur frei weitergebbare Lizenzen (CC0, CC BY,
//       CC BY-SA, gemeinfrei) werden übernommen. Treffer landen als Kandidaten in tools/seed-labels/work/.
//   dotnet run --project tools/seed-labels -- build
//       Verarbeitet alle von Hand freigegebenen Kandidaten ("accepted": true in work/candidates.json, optional mit
//       "corners": [x1,y1, x2,y2, x3,y3, x4,y4] = links oben, rechts oben, rechts unten, links unten, 0..1) mit der
//       Etikettenextraktion der Anwendung zu 900 x 1200 JPEG und schreibt Bilder, Manifest, ATTRIBUTION.md und
//       die Liste der Weine ohne Bild nach src/WineCellar.Infrastructure/MasterData/masterdata/labels/.
using System.Net.Http.Headers;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
using WineCellar.Domain;
using WineCellar.Infrastructure.Imaging;
using WineCellar.Infrastructure.MasterData;

var root = FindRoot();
var dataDir = Path.Combine(root, "src", "WineCellar.Infrastructure", "MasterData", "masterdata");
var labelsDir = Path.Combine(dataDir, "labels");
var workDir = Path.Combine(root, "tools", "seed-labels", "work");
Directory.CreateDirectory(labelsDir);
Directory.CreateDirectory(workDir);

var json = new JsonSerializerOptions { WriteIndented = true, PropertyNamingPolicy = JsonNamingPolicy.CamelCase, PropertyNameCaseInsensitive = true };
await using var seedStream = File.OpenRead(Path.Combine(dataDir, "seed.v1.json"));
var seed = SeedPackage.Parse(seedStream);

switch (args.FirstOrDefault())
{
    case "search": await SearchAsync(); break;
    case "build": Build(); break;
    default: Console.WriteLine("Aufruf: seed-labels search [--only <id>] [--limit <n>] | build"); break;
}

async Task SearchAsync()
{
    var only = Option("--only");
    var limit = int.TryParse(Option("--limit"), out var l) ? l : int.MaxValue;
    var candidatesPath = Path.Combine(workDir, "candidates.json");
    var candidates = Load<List<Candidate>>(candidatesPath) ?? [];
    var manifest = Load<List<ManifestEntry>>(Path.Combine(labelsDir, "manifest.json")) ?? [];

    using var http = new HttpClient();
    http.DefaultRequestHeaders.UserAgent.Add(new ProductInfoHeaderValue("WineCellarSeedLabels", "1.0"));
    var searched = 0;
    foreach (var wine in seed.Wines)
    {
        if (only is not null && wine.Id != only) continue;
        if (manifest.Any(m => m.Id == wine.Id) || candidates.Any(c => c.Id == wine.Id)) continue;
        if (searched++ >= limit) break;

        var query = $"filetype:bitmap {wine.Producer} {wine.Name} {wine.Vintage}";
        var url = "https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=8"
                  + $"&gsrsearch={Uri.EscapeDataString(query)}&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=1600";
        var node = JsonNode.Parse(await http.GetStringAsync(url));
        IEnumerable<JsonNode> pages = node?["query"]?["pages"]?.AsObject().Select(p => p.Value!).OrderBy(p => (int?)p["index"] ?? 0) ?? Enumerable.Empty<JsonNode>();

        Candidate? found = null;
        foreach (var page in pages)
        {
            var info = page["imageinfo"]?[0];
            if (info is null || (string?)info["mime"] != "image/jpeg") continue;
            var meta = info["extmetadata"];
            var license = (string?)meta?["LicenseShortName"]?["value"] ?? string.Empty;
            if (!IsFreeLicense(license)) continue;
            var title = ((string?)page["title"] ?? string.Empty);
            found = new Candidate
            {
                Id = wine.Id,
                Title = title,
                PageUrl = (string?)info["descriptionurl"] ?? string.Empty,
                FileUrl = (string?)info["thumburl"] ?? (string?)info["url"] ?? string.Empty,
                Author = StripHtml((string?)meta?["Artist"]?["value"] ?? "unbekannt"),
                License = license,
                LicenseUrl = (string?)meta?["LicenseUrl"]?["value"],
                Width = (int?)info["thumbwidth"] ?? 0,
                Height = (int?)info["thumbheight"] ?? 0,
            };
            break;
        }

        if (found is null) { Console.WriteLine($"- kein freies Bild: {wine.Id}"); continue; }
        await File.WriteAllBytesAsync(Path.Combine(workDir, $"{wine.Id}.src.jpg"), await http.GetByteArrayAsync(found.FileUrl));
        candidates.Add(found);
        Console.WriteLine($"+ {wine.Id}: {found.Title} ({found.License})");
        File.WriteAllText(candidatesPath, JsonSerializer.Serialize(candidates, json));
        await Task.Delay(500); // gentle on the API
    }

    Console.WriteLine($"Kandidaten: {candidates.Count}. Zum Freigeben \"accepted\": true in {candidatesPath} setzen, dann 'build'.");
}

void Build()
{
    var candidates = Load<List<Candidate>>(Path.Combine(workDir, "candidates.json")) ?? [];
    var manifestPath = Path.Combine(labelsDir, "manifest.json");
    var manifest = Load<List<ManifestEntry>>(manifestPath) ?? [];
    var extractor = new SkiaLabelImageExtractor();

    foreach (var c in candidates.Where(c => c.Accepted))
    {
        var photoPath = Path.Combine(workDir, $"{c.Id}.src.jpg");
        if (!File.Exists(photoPath)) { Console.WriteLine($"! Rohbild fehlt: {c.Id}"); continue; }
        var photo = File.ReadAllBytes(photoPath);
        var corners = c.Corners is { Length: 8 } k
            ? new LabelCorners(new(k[0], k[1]), new(k[2], k[3]), new(k[4], k[5]), new(k[6], k[7]))
            : CenteredPortrait(c.Width, c.Height);
        File.WriteAllBytes(Path.Combine(labelsDir, $"{c.Id}.jpg"), extractor.Extract(photo, corners));
        manifest.RemoveAll(m => m.Id == c.Id);
        manifest.Add(new ManifestEntry { Id = c.Id, Title = c.Title, Source = c.PageUrl, Author = c.Author, License = c.License, LicenseUrl = c.LicenseUrl });
        Console.WriteLine($"* {c.Id}");
    }

    manifest = [.. manifest.OrderBy(m => m.Id, StringComparer.Ordinal)];
    File.WriteAllText(manifestPath, JsonSerializer.Serialize(manifest, json));

    var attribution = new System.Text.StringBuilder("# Quellen der Etikettenbilder\n\nDie Etiketten des Grundbestands stammen von Wikimedia Commons und stehen unter den genannten Lizenzen.\n\n");
    foreach (var m in manifest)
    {
        var wine = seed.Wines.FirstOrDefault(w => w.Id == m.Id);
        attribution.Append($"- **{wine?.Producer} – {wine?.Name}**: {m.Title}, Urheber: {m.Author}, Lizenz: {m.License}")
            .Append(m.LicenseUrl is null ? "" : $" ({m.LicenseUrl})").Append($", Quelle: {m.Source}\n");
    }
    File.WriteAllText(Path.Combine(labelsDir, "ATTRIBUTION.md"), attribution.ToString());

    var missing = seed.Wines.Where(w => manifest.All(m => m.Id != w.Id)).Select(w => $"{w.Id}\t{w.Producer} – {w.Name}");
    File.WriteAllLines(Path.Combine(labelsDir, "missing.txt"), missing);
    Console.WriteLine($"Etiketten: {manifest.Count} von {seed.Wines.Count}; Weine ohne Bild siehe labels/missing.txt");
}

// ----- helpers -----

string? Option(string name)
{
    var i = Array.IndexOf(args, name);
    return i >= 0 && i + 1 < args.Length ? args[i + 1] : null;
}

T? Load<T>(string path) where T : class => File.Exists(path) ? JsonSerializer.Deserialize<T>(File.ReadAllText(path), json) : null;

static string FindRoot()
{
    for (var dir = new DirectoryInfo(Directory.GetCurrentDirectory()); dir is not null; dir = dir.Parent)
        if (File.Exists(Path.Combine(dir.FullName, "WineCellar.slnx"))) return dir.FullName;
    throw new InvalidOperationException("WineCellar.slnx nicht gefunden - bitte im Repository starten.");
}

static bool IsFreeLicense(string license) =>
    Regex.IsMatch(license.Trim(), @"^(CC0.*|CC[ -]BY([ -]SA)?[ -]?[\d.]*( \w+)?|Public domain.*|PD[ -].*)$", RegexOptions.IgnoreCase)
    && !Regex.IsMatch(license, @"\b(NC|ND)\b", RegexOptions.IgnoreCase);

static string StripHtml(string html) => Regex.Replace(System.Net.WebUtility.HtmlDecode(Regex.Replace(html, "<[^>]+>", "")), @"\s+", " ").Trim();

/// <summary>The largest centered 3:4 portrait rectangle of a photo (for label scans that already show only the label).</summary>
static LabelCorners CenteredPortrait(int width, int height)
{
    if (width <= 0 || height <= 0) return LabelCorners.Centered;
    var (w, h) = width * 4.0 >= height * 3.0 ? (height * 0.75 / width, 1.0) : (1.0, width * 4.0 / 3.0 / height);
    var (x0, y0, x1, y1) = ((1 - w) / 2, (1 - h) / 2, (1 + w) / 2, (1 + h) / 2);
    return new LabelCorners(new(x0, y0), new(x1, y0), new(x1, y1), new(x0, y1));
}

sealed class Candidate
{
    public string Id { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string PageUrl { get; set; } = string.Empty;
    public string FileUrl { get; set; } = string.Empty;
    public string Author { get; set; } = string.Empty;
    public string License { get; set; } = string.Empty;
    public string? LicenseUrl { get; set; }
    public int Width { get; set; }
    public int Height { get; set; }
    public bool Accepted { get; set; }
    public double[]? Corners { get; set; }
}

sealed class ManifestEntry
{
    public string Id { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Source { get; set; } = string.Empty;
    public string Author { get; set; } = string.Empty;
    public string License { get; set; } = string.Empty;
    public string? LicenseUrl { get; set; }
}
