namespace WineCellar.Infrastructure.MasterData;

/// <summary>Records which version of a shipped data set (e.g. "wine-master-data") has been imported.</summary>
public class SeedHistory
{
    public string Name { get; set; } = string.Empty;
    public int Version { get; set; }
    public DateTime AppliedAt { get; set; } = DateTime.UtcNow;
}
