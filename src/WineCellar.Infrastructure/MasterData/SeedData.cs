using System.Text.Json;

namespace WineCellar.Infrastructure.MasterData;

public sealed class SeedRegionData
{
    public string Key { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public List<string> Aliases { get; set; } = [];
    public List<SeedRegionData> Regions { get; set; } = [];
}

public sealed class SeedCountryData
{
    public string Key { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public List<string> Aliases { get; set; } = [];
    public List<SeedRegionData> Regions { get; set; } = [];
}

public sealed class SeedWineData
{
    public string Id { get; set; } = string.Empty;
    public string? Producer { get; set; }
    public string Name { get; set; } = string.Empty;
    public int? Vintage { get; set; }
    public string Type { get; set; } = "Red";

    /// <summary>Key of the (most specific) region; the country follows from the region tree.</summary>
    public string Region { get; set; } = string.Empty;

    public List<string> Grapes { get; set; } = [];
    public int? From { get; set; }
    public int? Until { get; set; }
}

public sealed class SeedData
{
    public int Version { get; set; }
    public List<SeedCountryData> Countries { get; set; } = [];
    public List<string> Grapes { get; set; } = [];
    public List<SeedWineData> Wines { get; set; } = [];
}

/// <summary>The data set to import plus a loader for the label image of a wine (by its seed id; null = no image).</summary>
public sealed class SeedPackage(SeedData data, Func<string, byte[]?> labelLoader)
{
    public const string Name = "wine-master-data";

    public SeedData Data { get; } = data;
    public byte[]? LoadLabel(string wineId) => labelLoader(wineId);

    private static readonly JsonSerializerOptions JsonOptions = new() { PropertyNameCaseInsensitive = true };

    public static SeedData Parse(Stream json) =>
        JsonSerializer.Deserialize<SeedData>(json, JsonOptions) ?? throw new InvalidOperationException("Leerer Grundbestand.");

    /// <summary>The package embedded in this assembly (seed.v1.json and masterdata/labels/*.jpg).</summary>
    public static SeedPackage LoadEmbedded()
    {
        var assembly = typeof(SeedPackage).Assembly;
        var names = assembly.GetManifestResourceNames();
        var dataName = names.Single(n => n.EndsWith(".masterdata.seed.v1.json", StringComparison.Ordinal));
        using var stream = assembly.GetManifestResourceStream(dataName)!;
        var data = Parse(stream);

        byte[]? Load(string id)
        {
            var suffix = $".masterdata.labels.{id}.jpg";
            var name = names.FirstOrDefault(n => n.EndsWith(suffix, StringComparison.Ordinal));
            if (name is null) return null;
            using var s = assembly.GetManifestResourceStream(name)!;
            using var ms = new MemoryStream();
            s.CopyTo(ms);
            return ms.ToArray();
        }

        return new SeedPackage(data, Load);
    }
}
