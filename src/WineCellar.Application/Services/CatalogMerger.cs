using Microsoft.EntityFrameworkCore;
using WineCellar.Domain;

namespace WineCellar.Application.Services;

/// <summary>
/// One-off, idempotent data step after switching to the shared catalog:
/// 1. merges the formerly private countries, regions, aliases and grape varieties of all users by name,
/// 2. computes the identity of catalog wines still carrying a placeholder key and merges equal ones
///    (master data per field from the most recently changed entry, the best rated label, one cellar entry per user),
/// 3. links tastings to the catalog wine they name unambiguously.
/// Does nothing when there is nothing left to do.
/// </summary>
public class CatalogMerger(IAppDbContext db, ILabelQualityRater? rater = null)
{
    public async Task RunAsync(CancellationToken ct = default)
    {
        await MergeCountriesAsync(ct);
        await MergeRegionsAsync(ct);
        await MergeAliasesAsync(ct);
        await MergeGrapesAsync(ct);
        if (await db.CatalogWines.AnyAsync(c => c.NormalizedKey.StartsWith(CatalogKey.PlaceholderPrefix), ct))
        {
            await MergeCatalogAsync(ct);
            await LinkTastingsAsync(ct);
        }
    }

    // ----- shared lists -----

    private async Task MergeCountriesAsync(CancellationToken ct)
    {
        var countries = await db.Countries.ToListAsync(ct);
        var groups = countries.GroupBy(c => c.NormalizedName).Where(g => g.Count() > 1).ToList();
        if (groups.Count == 0) return;

        foreach (var group in groups)
        {
            var keep = PickCountry(group);
            var dropIds = group.Where(c => c != keep).Select(c => c.Id).ToList();
            foreach (var w in await db.CatalogWines.Where(w => w.CountryId != null && dropIds.Contains(w.CountryId.Value)).ToListAsync(ct))
                w.CountryId = keep.Id;
            foreach (var r in await db.Regions.Where(r => dropIds.Contains(r.CountryId)).ToListAsync(ct))
                r.CountryId = keep.Id;
            foreach (var a in await db.OriginAliases.Where(a => dropIds.Contains(a.CountryId)).ToListAsync(ct))
                a.CountryId = keep.Id;
        }
        await db.SaveChangesAsync(ct);
        foreach (var group in groups)
        {
            var keep = PickCountry(group);
            db.Countries.RemoveRange(group.Where(c => c != keep));
        }
        await db.SaveChangesAsync(ct);
    }

    /// <summary>Same country and name (the index allows one name per country, regardless of the hierarchy).</summary>
    private async Task MergeRegionsAsync(CancellationToken ct)
    {
        var regions = await db.Regions.ToListAsync(ct);
        var groups = regions.GroupBy(r => (r.CountryId, r.NormalizedName)).Where(g => g.Count() > 1).ToList();
        if (groups.Count == 0) return;

        var replaced = new Dictionary<Guid, Guid>();
        foreach (var group in groups)
        {
            var keep = group.OrderBy(r => r.Name, StringComparer.Ordinal).ThenBy(r => r.Id).First();
            foreach (var drop in group.Where(r => r != keep)) replaced[drop.Id] = keep.Id;
        }
        var dropIds = replaced.Keys.ToList();
        foreach (var w in await db.CatalogWines.Where(w => w.RegionId != null && dropIds.Contains(w.RegionId.Value)).ToListAsync(ct))
            w.RegionId = replaced[w.RegionId!.Value];
        foreach (var r in regions.Where(r => r.ParentRegionId is { } p && replaced.ContainsKey(p)))
            r.ParentRegionId = replaced[r.ParentRegionId!.Value];
        foreach (var r in regions.Where(r => r.ParentRegionId == r.Id))
            r.ParentRegionId = null;
        foreach (var a in await db.OriginAliases.Where(a => a.RegionId != null && dropIds.Contains(a.RegionId.Value)).ToListAsync(ct))
            a.RegionId = replaced[a.RegionId!.Value];
        await db.SaveChangesAsync(ct);
        db.Regions.RemoveRange(regions.Where(r => replaced.ContainsKey(r.Id)));
        await db.SaveChangesAsync(ct);
    }

    private async Task MergeAliasesAsync(CancellationToken ct)
    {
        var aliases = await db.OriginAliases.ToListAsync(ct);
        var duplicates = aliases.GroupBy(a => (a.CountryId, a.RegionId, a.NormalizedName))
            .SelectMany(g => g.OrderBy(a => a.Id).Skip(1)).ToList();
        if (duplicates.Count == 0) return;
        db.OriginAliases.RemoveRange(duplicates);
        await db.SaveChangesAsync(ct);
    }

    private async Task MergeGrapesAsync(CancellationToken ct)
    {
        var grapes = await db.GrapeVarieties.ToListAsync(ct);
        var groups = grapes.GroupBy(g => g.NormalizedName).Where(g => g.Count() > 1).ToList();
        if (groups.Count == 0) return;

        var replaced = new Dictionary<Guid, Guid>();
        foreach (var group in groups)
        {
            var keep = group.OrderBy(g => g.Name, StringComparer.Ordinal).ThenBy(g => g.Id).First();
            foreach (var drop in group.Where(g => g != keep)) replaced[drop.Id] = keep.Id;
        }
        var dropIds = replaced.Keys.ToList();

        // Wine and tasting grapes are keyed by (owner, grape): re-insert under the kept variety, skip duplicates.
        var added = new HashSet<(Guid, Guid)>();
        var wineGrapes = await db.WineGrapes.Where(g => dropIds.Contains(g.GrapeVarietyId)).ToListAsync(ct);
        foreach (var g in wineGrapes)
        {
            db.WineGrapes.Remove(g);
            var target = replaced[g.GrapeVarietyId];
            if (!await db.WineGrapes.AnyAsync(x => x.CatalogWineId == g.CatalogWineId && x.GrapeVarietyId == target, ct)
                && added.Add((g.CatalogWineId, target)))
                db.WineGrapes.Add(new WineGrape { CatalogWineId = g.CatalogWineId, GrapeVarietyId = target, Position = g.Position, Percent = g.Percent });
        }
        var tastingGrapes = await db.TastingGrapes.Where(g => dropIds.Contains(g.GrapeVarietyId)).ToListAsync(ct);
        foreach (var g in tastingGrapes)
        {
            db.TastingGrapes.Remove(g);
            var target = replaced[g.GrapeVarietyId];
            if (!await db.TastingGrapes.AnyAsync(x => x.TastingId == g.TastingId && x.GrapeVarietyId == target, ct)
                && added.Add((g.TastingId, target)))
                db.TastingGrapes.Add(new TastingGrape { TastingId = g.TastingId, GrapeVarietyId = target, Position = g.Position, Percent = g.Percent });
        }
        await db.SaveChangesAsync(ct);
        db.GrapeVarieties.RemoveRange(grapes.Where(g => replaced.ContainsKey(g.Id)));
        await db.SaveChangesAsync(ct);
    }

    /// <summary>The same entry survives on every run (by name, then id).</summary>
    private static Country PickCountry(IEnumerable<Country> group) =>
        group.OrderBy(c => c.Name, StringComparer.Ordinal).ThenBy(c => c.Id).First();

    // ----- catalog wines -----

    private async Task MergeCatalogAsync(CancellationToken ct)
    {
        var all = await db.CatalogWines.ToListAsync(ct);
        // Keys are only written at the end: until the duplicates are gone they would collide in the unique index.
        var groups = all.GroupBy(c => c.HasPlaceholderKey ? CatalogKey.Of(c.Producer, c.Name, c.Vintage, c.BottleSizeMl) : c.NormalizedKey).ToList();

        // 1. Per group: keeper (most recently changed), master data per field, best label.
        var losers = new List<CatalogWine>();
        var keeperOf = new Dictionary<Guid, CatalogWine>();
        foreach (var group in groups)
        {
            var ordered = group.OrderByDescending(c => c.UpdatedAt).ThenBy(c => c.Id).ToList();
            var keep = ordered[0];
            foreach (var other in ordered.Skip(1))
            {
                keeperOf[other.Id] = keep;
                losers.Add(other);
                FillEmpty(keep, other);
            }
            if (ordered.Count > 1) await ChooseImagesAsync(keep, ordered, ct);
        }

        // 2. Cellar entries: one per user and catalog wine; slots, archive and activities follow the kept entry.
        var loserIds = losers.Select(l => l.Id).ToList();
        var wines = await db.Wines.IgnoreAutoIncludes()
            .Where(w => loserIds.Contains(w.CatalogWineId) || keeperOf.Values.Select(k => k.Id).Contains(w.CatalogWineId))
            .ToListAsync(ct);
        var removed = new HashSet<Guid>();
        foreach (var byOwner in wines.GroupBy(w => (w.OwnerId, Catalog: keeperOf.GetValueOrDefault(w.CatalogWineId)?.Id ?? w.CatalogWineId)))
        {
            var entries = byOwner.OrderBy(w => w.CreatedAt).ThenBy(w => w.Id).ToList();
            var keep = entries[0];
            foreach (var drop in entries.Skip(1))
            {
                if (drop.Quantity > 0) keep.AddBottles(drop.Quantity);
                keep.PurchasePrice ??= drop.PurchasePrice;
                keep.Notes = JoinNotes(keep.Notes, drop.Notes);
                foreach (var s in await db.RackSlots.Where(s => s.WineId == drop.Id).ToListAsync(ct)) s.WineId = keep.Id;
                foreach (var r in await db.ConsumptionRecords.Where(r => r.WineId == drop.Id).ToListAsync(ct)) r.WineId = keep.Id;
                foreach (var f in await db.FeedEvents.Where(f => f.WineId == drop.Id).ToListAsync(ct)) f.WineId = keep.Id;
            }
            await db.SaveChangesAsync(ct);
            db.Wines.RemoveRange(entries.Skip(1));
            foreach (var d in entries.Skip(1)) removed.Add(d.Id);
            await db.SaveChangesAsync(ct);
        }
        foreach (var w in wines.Where(w => !removed.Contains(w.Id) && keeperOf.ContainsKey(w.CatalogWineId)))
            w.CatalogWineId = keeperOf[w.CatalogWineId].Id;
        foreach (var t in await db.Tastings.Where(t => t.CatalogWineId != null && loserIds.Contains(t.CatalogWineId.Value)).ToListAsync(ct))
            t.CatalogWineId = keeperOf[t.CatalogWineId!.Value].Id;
        // Watchlist: one entry per user and catalog wine; of duplicates the oldest stays.
        var keptWatch = (await db.WatchlistEntries.Where(e => !loserIds.Contains(e.CatalogWineId)).Select(e => new { e.OwnerId, e.CatalogWineId }).ToListAsync(ct))
            .Select(e => (e.OwnerId, e.CatalogWineId)).ToHashSet();
        foreach (var e in await db.WatchlistEntries.Where(e => loserIds.Contains(e.CatalogWineId)).OrderBy(e => e.CreatedAt).ToListAsync(ct))
        {
            var target = keeperOf[e.CatalogWineId].Id;
            if (keptWatch.Add((e.OwnerId, target))) e.CatalogWineId = target;
            else db.WatchlistEntries.Remove(e);
        }
        await db.SaveChangesAsync(ct);

        // 3. Remove the merged catalog wines (their keys are still the duplicates' - remove before saving the keys).
        db.CatalogWines.RemoveRange(losers);
        await db.SaveChangesAsync(ct);
        foreach (var c in all.Except(losers).Where(c => c.HasPlaceholderKey)) c.RecomputeKey();
        await db.SaveChangesAsync(ct);
    }

    /// <summary>Fields still empty on the kept wine are taken from the other one.</summary>
    private static void FillEmpty(CatalogWine keep, CatalogWine other)
    {
        keep.Barcode ??= other.Barcode;
        keep.BottleForm ??= other.BottleForm;
        if (keep.CountryId is null) (keep.CountryId, keep.RegionId) = (other.CountryId, other.RegionId);
        if (keep.DrinkFrom is null && keep.DrinkUntil is null) (keep.DrinkFrom, keep.DrinkUntil) = (other.DrinkFrom, other.DrinkUntil);
        if (keep.DrinkPeak is null) (keep.DrinkPeak, keep.DrinkSpread) = (other.DrinkPeak, other.DrinkSpread);
        if (keep.BottleShapeJson is null && other.BottleShapeJson is not null)
            (keep.BottleShapeJson, keep.BottleImageId, other.BottleImageId) = (other.BottleShapeJson, other.BottleImageId, null);
        if (keep.Grapes.Count == 0 && other.Grapes.Count > 0)
            keep.SetGrapes(other.Grapes.OrderBy(g => g.Position).Select(g => new GrapeShare(g.GrapeVarietyId, g.Percent)).ToList());
    }

    /// <summary>
    /// Keeps the best rated front and back label of the group on <paramref name="keep"/> and deletes the others'
    /// images. Unrated labels are rated first; without a rating service the kept wine's own label wins.
    /// </summary>
    private async Task ChooseImagesAsync(CatalogWine keep, IReadOnlyList<CatalogWine> group, CancellationToken ct)
    {
        var front = new List<(CatalogWine Wine, int? Score)>();
        var back = new List<(CatalogWine Wine, int? Score)>();
        foreach (var c in group)
        {
            if (c.LabelImageId is { } l) front.Add((c, c.LabelScore ?? await RateAsync(l, ct)));
            if (c.BackImageId is { } b) back.Add((c, c.BackScore ?? await RateAsync(b, ct)));
        }

        var bestFront = front.OrderByDescending(x => x.Score ?? -1).ThenByDescending(x => x.Wine == keep).FirstOrDefault();
        if (bestFront.Wine is { } f && f != keep)
        {
            await DeleteImagesAsync(ct, keep.LabelImageId, keep.LabelSourceImageId);
            (keep.LabelImageId, keep.LabelSourceImageId, keep.LabelCornersJson) = (f.LabelImageId, f.LabelSourceImageId, f.LabelCornersJson);
            (f.LabelImageId, f.LabelSourceImageId) = (null, null);
        }
        if (bestFront.Wine is not null) keep.LabelScore = bestFront.Score;

        var bestBack = back.OrderByDescending(x => x.Score ?? -1).ThenByDescending(x => x.Wine == keep).FirstOrDefault();
        if (bestBack.Wine is { } b2 && b2 != keep)
        {
            await DeleteImagesAsync(ct, keep.BackImageId, keep.BackSourceImageId);
            (keep.BackImageId, keep.BackSourceImageId, keep.BackCornersJson) = (b2.BackImageId, b2.BackSourceImageId, b2.BackCornersJson);
            (b2.BackImageId, b2.BackSourceImageId) = (null, null);
        }
        if (bestBack.Wine is not null) keep.BackScore = bestBack.Score;

        foreach (var c in group.Where(c => c != keep))
            await DeleteImagesAsync(ct, c.LabelImageId, c.LabelSourceImageId, c.BackImageId, c.BackSourceImageId, c.BottleImageId);
    }

    private async Task<int?> RateAsync(Guid imageId, CancellationToken ct)
    {
        if (rater is null) return null;
        var image = await db.StoredImages.AsNoTracking().FirstOrDefaultAsync(i => i.Id == imageId, ct);
        if (image is null) return null;
        return await rater.RateAsync(image.Data, image.ContentType, ct);
    }

    private async Task DeleteImagesAsync(CancellationToken ct, params Guid?[] ids)
    {
        var list = ids.OfType<Guid>().ToList();
        if (list.Count == 0) return;
        db.StoredImages.RemoveRange(await db.StoredImages.Where(i => list.Contains(i.Id)).ToListAsync(ct));
    }

    private static string? JoinNotes(string? a, string? b) =>
        string.IsNullOrWhiteSpace(b) || a == b ? a
        : string.IsNullOrWhiteSpace(a) ? b
        : (a + "\n" + b) is var joined && joined.Length <= 4000 ? joined : joined[..4000];

    // ----- tastings -----

    /// <summary>Links tastings whose producer, name and vintage name exactly one catalog wine (any bottle size).</summary>
    private async Task LinkTastingsAsync(CancellationToken ct)
    {
        var keys = await db.CatalogWines.AsNoTracking().Select(c => new { c.Id, c.Producer, c.Name, c.Vintage }).ToListAsync(ct);
        var byIdentity = keys.ToLookup(k => CatalogKey.Of(k.Producer, k.Name, k.Vintage, 0));
        foreach (var t in await db.Tastings.IgnoreAutoIncludes().Where(t => t.CatalogWineId == null).ToListAsync(ct))
        {
            var hits = byIdentity[CatalogKey.Of(t.Producer, t.Name, t.Vintage, 0)].ToList();
            if (hits.Count == 1) t.CatalogWineId = hits[0].Id;
        }
        await db.SaveChangesAsync(ct);
    }
}
