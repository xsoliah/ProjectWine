using WineCellar.Domain;

namespace WineCellar.Application.Services;

/// <summary>
/// Decides whether a submitted label replaces the catalog wine's current one. Without a configured rater every
/// submission is taken (as before the catalog); with a rater only a strictly better score wins, and when rating
/// fails the current label stays.
/// </summary>
public class LabelJudge(ILabelQualityRater? rater = null)
{
    public record Verdict(bool Accepted, int? Score, LabelSubmissionDto Submission);

    public async Task<Verdict> JudgeAsync(byte[] label, string contentType, bool hasCurrent, int? currentScore, CancellationToken ct)
    {
        if (rater is null)
            return new(true, null, new(true, null, currentScore, "Dein Etikett wird jetzt verwendet."));

        var score = await rater.RateAsync(label, contentType, ct);
        if (LabelQuality.Replaces(score, hasCurrent, currentScore))
            return new(true, score, new(true, score, currentScore, "Dein Etikett wird jetzt verwendet."));

        var message = score is null
            ? "Das Etikett konnte gerade nicht bewertet werden – das vorhandene Etikett bleibt."
            : $"Es gibt bereits ein besseres Etikett (Note {currentScore} gegenüber {score}) – es bleibt erhalten.";
        return new(false, score, new(false, score, currentScore, message));
    }
}
