using Microsoft.EntityFrameworkCore;
using WineCellar.Domain;

namespace WineCellar.Infrastructure.MasterData;

/// <summary>
/// Imports the shipped master data (countries, regions, grape varieties, well-known catalog wines with labels) once
/// per version, in one transaction. Existing data is reused (never changed except for empty fields and a missing
/// label of a catalog wine); the imported version is recorded only at the very end.
/// </summary>
public sealed class MasterDataSeeder(AppDbContext db, SeedPackage package, TimeProvider? clock = null)
{
    public const string SystemOwner = "system";
    private const int BottleSizeMl = 750;

    private readonly TimeProvider _clock = clock ?? TimeProvider.System;

    /// <summary>Returns false when this version is already imported (nothing is touched).</summary>
    public async Task<bool> RunAsync(CancellationToken ct = default)
    {
        var data = package.Data;
        var done = await db.SeedHistory.AsNoTracking()
            .AnyAsync(h => h.Name == SeedPackage.Name && h.Version >= data.Version, ct);
        if (done) return false;

        await using var tx = await db.Database.BeginTransactionAsync(ct);
        try
        {
            var now = _clock.GetUtcNow().UtcDateTime;
            await EnsureSystemUserAsync(ct);
            var regions = await ImportOriginsAsync(data, ct);
            var grapes = await ImportGrapesAsync(data, ct);
            await ImportWinesAsync(data, regions, grapes, now, ct);

            var history = await db.SeedHistory.FirstOrDefaultAsync(h => h.Name == SeedPackage.Name, ct);
            if (history is null) db.SeedHistory.Add(new SeedHistory { Name = SeedPackage.Name, Version = data.Version, AppliedAt = now });
            else (history.Version, history.AppliedAt) = (data.Version, now);
            await db.SaveChangesAsync(ct);
            await tx.CommitAsync(ct);
            return true;
        }
        catch
        {
            await tx.RollbackAsync(CancellationToken.None);
            db.ChangeTracker.Clear();
            throw;
        }
    }

    /// <summary>
    /// Images have a foreign key to their owner, so the seed owner exists as a locked user without password
    /// (it cannot sign in and has no profile, hence is never found or shown anywhere).
    /// </summary>
    private async Task EnsureSystemUserAsync(CancellationToken ct)
    {
        if (await db.Users.AnyAsync(u => u.Id == SystemOwner, ct)) return;
        db.Users.Add(new AppUser
        {
            Id = SystemOwner,
            UserName = "wine-master-data",
            NormalizedUserName = "WINE-MASTER-DATA",
            LockoutEnabled = true,
            LockoutEnd = DateTimeOffset.MaxValue,
            SecurityStamp = Guid.NewGuid().ToString("N"),
        });
        await db.SaveChangesAsync(ct);
    }

    // ----- countries, regions, aliases -----

    private sealed record Place(Guid CountryId, Guid? RegionId);

    private async Task<Dictionary<string, Place>> ImportOriginsAsync(SeedData data, CancellationToken ct)
    {
        var countries = await db.Countries.ToListAsync(ct);
        var regions = await db.Regions.ToListAsync(ct);
        var aliases = await db.OriginAliases.ToListAsync(ct);
        var places = new Dictionary<string, Place>(StringComparer.Ordinal);

        foreach (var sc in data.Countries)
        {
            var names = Folded(sc.Name, sc.Aliases);
            var country = countries.FirstOrDefault(c => names.Contains(c.NormalizedName))
                ?? countries.Where(c => aliases.Any(a => a.RegionId == null && a.CountryId == c.Id && names.Contains(a.NormalizedName)))
                    .OrderBy(c => c.Name, StringComparer.Ordinal).FirstOrDefault();
            if (country is null)
            {
                country = new Country { OwnerId = SystemOwner };
                country.Rename(sc.Name);
                db.Countries.Add(country);
                countries.Add(country);
            }
            places[sc.Key] = new Place(country.Id, null);

            // Names already taken inside this country (own name, regions, aliases) - aliases must not clash with them.
            var taken = new HashSet<string>(StringComparer.Ordinal) { country.NormalizedName };
            foreach (var r in regions.Where(r => r.CountryId == country.Id)) taken.Add(r.NormalizedName);
            foreach (var a in aliases.Where(a => a.CountryId == country.Id)) taken.Add(a.NormalizedName);

            AddAliases(country.Id, null, sc.Aliases, taken, aliases);
            foreach (var sr in sc.Regions) ImportRegion(sr, country, null, regions, aliases, taken, places);
        }

        await db.SaveChangesAsync(ct);
        return places;
    }

    private void ImportRegion(SeedRegionData sr, Country country, Region? parent, List<Region> regions,
        List<OriginAlias> aliases, HashSet<string> taken, Dictionary<string, Place> places)
    {
        var names = Folded(sr.Name, sr.Aliases);
        var region = regions.FirstOrDefault(r => r.CountryId == country.Id && names.Contains(r.NormalizedName))
            ?? regions.Where(r => r.CountryId == country.Id
                    && aliases.Any(a => a.RegionId == r.Id && names.Contains(a.NormalizedName)))
                .OrderBy(r => r.Name, StringComparer.Ordinal).FirstOrDefault();
        if (region is null)
        {
            region = new Region { OwnerId = SystemOwner, CountryId = country.Id, ParentRegionId = parent?.Id };
            region.Rename(sr.Name);
            db.Regions.Add(region);
            regions.Add(region);
            taken.Add(region.NormalizedName);
        }
        places[sr.Key] = new Place(country.Id, region.Id);
        AddAliases(country.Id, region.Id, sr.Aliases, taken, aliases);
        foreach (var child in sr.Regions) ImportRegion(child, country, region, regions, aliases, taken, places);
    }

    private void AddAliases(Guid countryId, Guid? regionId, IEnumerable<string> names, HashSet<string> taken, List<OriginAlias> aliases)
    {
        foreach (var name in names)
        {
            var folded = OriginName.Fold(name);
            if (folded.Length == 0 || !taken.Add(folded)) continue;
            var alias = new OriginAlias { OwnerId = SystemOwner, CountryId = countryId, RegionId = regionId };
            alias.SetName(name);
            db.OriginAliases.Add(alias);
            aliases.Add(alias);
        }
    }

    private static HashSet<string> Folded(string name, IEnumerable<string> aliases) =>
        new[] { name }.Concat(aliases).Select(OriginName.Fold).Where(n => n.Length > 0).ToHashSet(StringComparer.Ordinal);

    // ----- grapes -----

    private async Task<Dictionary<string, GrapeVariety>> ImportGrapesAsync(SeedData data, CancellationToken ct)
    {
        var existing = await db.GrapeVarieties.ToListAsync(ct);
        var byName = existing.GroupBy(g => g.NormalizedName).ToDictionary(g => g.Key, g => g.First(), StringComparer.Ordinal);
        var result = new Dictionary<string, GrapeVariety>(StringComparer.Ordinal);

        foreach (var name in data.Grapes)
        {
            var key = OriginName.Normalize(name);
            if (!byName.TryGetValue(key, out var grape))
            {
                grape = new GrapeVariety { OwnerId = SystemOwner };
                grape.Rename(name);
                db.GrapeVarieties.Add(grape);
                byName[key] = grape;
            }
            result[name] = grape;
        }

        await db.SaveChangesAsync(ct);
        return result;
    }

    // ----- catalog wines -----

    private async Task ImportWinesAsync(SeedData data, Dictionary<string, Place> places,
        Dictionary<string, GrapeVariety> grapes, DateTime now, CancellationToken ct)
    {
        var keys = data.Wines.ToDictionary(w => w.Id, w => CatalogKey.Of(w.Producer, w.Name, w.Vintage, BottleSizeMl), StringComparer.Ordinal);
        var keyList = keys.Values.ToList();
        var existing = (await db.CatalogWines.Where(w => keyList.Contains(w.NormalizedKey)).ToListAsync(ct))
            .ToDictionary(w => w.NormalizedKey, StringComparer.Ordinal);

        foreach (var sw in data.Wines)
        {
            if (!places.TryGetValue(sw.Region, out var place))
                throw new InvalidOperationException($"Wein '{sw.Id}': unbekannte Region '{sw.Region}'.");
            var shares = sw.Grapes.Select(g => grapes.TryGetValue(g, out var grape)
                ? new GrapeShare(grape.Id, null)
                : throw new InvalidOperationException($"Wein '{sw.Id}': unbekannte Rebsorte '{g}'.")).ToList();
            if (!Enum.TryParse<WineType>(sw.Type, out var type))
                throw new InvalidOperationException($"Wein '{sw.Id}': unbekannte Art '{sw.Type}'.");

            var key = keys[sw.Id];
            if (existing.TryGetValue(key, out var wine))
            {
                // Only fill what is empty.
                if (wine.CountryId is null && wine.RegionId is null)
                    (wine.CountryId, wine.RegionId) = (place.CountryId, place.RegionId);
                if (wine.Grapes.Count == 0 && shares.Count > 0) wine.SetGrapes(shares);
                if (wine.DrinkFrom is null && wine.DrinkUntil is null && wine.DrinkPeak is null)
                    (wine.DrinkFrom, wine.DrinkUntil) = (sw.From, sw.Until);
            }
            else
            {
                wine = new CatalogWine { Type = type, CountryId = place.CountryId, RegionId = place.RegionId, DrinkFrom = sw.From, DrinkUntil = sw.Until };
                wine.SetIdentity(sw.Producer, sw.Name, sw.Vintage, BottleSizeMl);
                wine.SetGrapes(shares);
                wine.CreatedAt = wine.UpdatedAt = now;
                wine.UpdatedBy = SystemOwner;
                db.CatalogWines.Add(wine);
                existing[key] = wine;
            }

            if (wine.LabelImageId is null && package.LoadLabel(sw.Id) is { Length: > 0 } label)
            {
                var image = new StoredImage { OwnerId = SystemOwner, ContentType = "image/jpeg", Data = label, CreatedAt = now };
                db.StoredImages.Add(image);
                wine.LabelImageId = image.Id;
                wine.LabelScore = LabelQuality.SeedLabelScore;
            }
        }

        await db.SaveChangesAsync(ct);
    }
}
