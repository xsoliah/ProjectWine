using Microsoft.EntityFrameworkCore;
using WineCellar.Domain;

namespace WineCellar.Application.Services;

/// <summary>
/// Maps typed country/region names to the user's own origins: reuses existing entries (same name, alias,
/// language variant, one-letter difference), offers similar ones as suggestions and - when asked to -
/// creates what is missing, including the parent region of "Bolgheri (Toskana)".
/// </summary>
public class OriginResolver(IAppDbContext db, ICurrentUser user)
{
    public sealed record Resolution(
        Country? Country,
        string? NewCountry,
        Country? CountrySuggestion,
        Region? Region,
        string? NewRegion,
        string? NewRegionParent,
        Region? RegionSuggestion);

    /// <summary>
    /// <paramref name="countryId"/> wins over <paramref name="countryName"/>. With <paramref name="create"/> the
    /// missing country/regions are added to the context (the caller saves); otherwise they are only reported.
    /// </summary>
    public async Task<Resolution> ResolveAsync(
        Guid? countryId, string? countryName, string? regionName, bool create, CancellationToken ct = default)
    {
        var countryText = Clean(countryName);
        var regionText = Clean(regionName);

        // ----- Country -----
        Country? country = null, countrySuggestion = null;
        string? newCountry = null;
        if (countryId is { } cid)
        {
            country = await db.Countries.FirstOrDefaultAsync(c => c.Id == cid && c.OwnerId == user.UserId, ct)
                      ?? throw new NotFoundException("Land nicht gefunden.");
        }
        else if (countryText is not null)
        {
            var countries = await db.Countries.Where(c => c.OwnerId == user.UserId).ToListAsync(ct);
            var aliases = await db.OriginAliases
                .Where(a => a.OwnerId == user.UserId && a.RegionId == null).ToListAsync(ct);
            var match = OriginMatcher.Find(countryText, countries.Select(c =>
                new OriginCandidate(c.Id, c.Name, aliases.Where(a => a.CountryId == c.Id).Select(a => a.Name).ToList())));
            country = countries.FirstOrDefault(c => c.Id == match.Certain?.Id);
            countrySuggestion = countries.FirstOrDefault(c => c.Id == match.Suggestion?.Id);

            if (country is null)
            {
                if (!create)
                    newCountry = countryText;
                else
                {
                    country = new Country { OwnerId = user.UserId };
                    country.Rename(countryText);
                    db.Countries.Add(country);
                }
            }
        }

        if (regionText is null)
            return new Resolution(country, newCountry, countrySuggestion, null, null, null, null);
        if (country is null && newCountry is null)
            throw new DomainException("Eine Region kann nur zusammen mit einem Land angegeben werden.");

        // ----- Region (only against existing regions when the country exists) -----
        var regions = country is null || !await db.Countries.AnyAsync(c => c.Id == country.Id, ct)
            ? []
            : await db.Regions.Where(r => r.CountryId == country.Id).ToListAsync(ct);
        var regionAliases = regions.Count == 0
            ? []
            : await db.OriginAliases.Where(a => a.CountryId == country!.Id && a.RegionId != null).ToListAsync(ct);
        OriginMatch Find(string text) => OriginMatcher.Find(text, regions.Select(r =>
            new OriginCandidate(r.Id, r.Name, regionAliases.Where(a => a.RegionId == r.Id).Select(a => a.Name).ToList())));

        var (childText, parentText) = OriginMatcher.Split(regionText);
        var childMatch = Find(childText);
        var region = regions.FirstOrDefault(r => r.Id == childMatch.Certain?.Id);
        var regionSuggestion = regions.FirstOrDefault(r => r.Id == childMatch.Suggestion?.Id);
        if (region is not null)
            return new Resolution(country, newCountry, countrySuggestion, region, null, null, null);

        // The whole text may name an existing region ("Côtes du Rhône - Nord"): prefer that over splitting.
        if (parentText is not null)
        {
            var whole = Find(regionText);
            if (regions.FirstOrDefault(r => r.Id == whole.Certain?.Id) is { } wholeRegion)
                return new Resolution(country, newCountry, countrySuggestion, wholeRegion, null, null, null);
        }

        // New (sub)region, possibly below an existing or new parent.
        Region? parent = null;
        if (parentText is not null)
        {
            parent = regions.FirstOrDefault(r => r.Id == Find(parentText).Certain?.Id);
        }

        if (!create)
            return new Resolution(country, newCountry, countrySuggestion, null, childText, parentText, regionSuggestion);

        if (parentText is not null && parent is null)
        {
            parent = new Region { OwnerId = user.UserId, Country = country!, CountryId = country!.Id };
            parent.Rename(parentText);
            db.Regions.Add(parent);
        }
        var created = new Region { OwnerId = user.UserId, Country = country!, CountryId = country!.Id };
        created.Rename(childText);
        if (parent is not null)
        {
            created.Parent = parent;
            created.ParentRegionId = parent.Id;
        }
        db.Regions.Add(created);
        return new Resolution(country, null, countrySuggestion, created, null, null, regionSuggestion);
    }

    private static string? Clean(string? text) => string.IsNullOrWhiteSpace(text) ? null : text.Trim();
}
