using WineCellar.Domain;
using WineCellar.Infrastructure.Imaging;

namespace WineCellar.Specs.Unit;

/// <summary>Score reader of the label rater and the replacement rules, without network access.</summary>
public class LabelQualityTests
{
    [Theory]
    [InlineData("""{"score": 72}""", 72)]
    [InlineData("```json\n{\"score\": 88}\n```", 88)]
    [InlineData("""Sure: {"score": 140}""", 100)]
    [InlineData("""{"score": -3}""", 0)]
    [InlineData("""{"score": 55.6}""", 56)]
    public void Reader_ReadsScore(string text, int expected) => Assert.Equal(expected, ClaudeLabelQualityRater.ReadScore(text));

    [Theory]
    [InlineData("")]
    [InlineData("kein JSON")]
    [InlineData("""{"note": 5}""")]
    [InlineData("""{"score": "gut"}""")]
    public void Reader_RejectsUnusableAnswer(string text) => Assert.Null(ClaudeLabelQualityRater.ReadScore(text));

    [Fact]
    public void Apply_CapsLowResolution() => Assert.Equal(LabelQuality.LowResolutionCap, LabelQuality.Apply(90, 300, 800));

    [Fact]
    public void Apply_KeepsScoreOfLargeImage() => Assert.Equal(90, LabelQuality.Apply(90, 800, 1200));

    [Theory]
    [InlineData(50, false, null, true)]
    [InlineData(null, false, null, true)]
    [InlineData(60, true, 50, true)]
    [InlineData(50, true, 50, false)]
    [InlineData(40, true, 50, false)]
    [InlineData(null, true, 50, false)]
    [InlineData(10, true, null, true)]
    public void Replaces_OnlyWhenBetter(int? newScore, bool hasCurrent, int? current, bool expected) =>
        Assert.Equal(expected, LabelQuality.Replaces(newScore, hasCurrent, current));
}
