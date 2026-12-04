using Microsoft.EntityFrameworkCore;
using WineCellar.Domain;

namespace WineCellar.Infrastructure;

/// <summary>
/// One-off data fix after the folding rules for countries and regions changed (accents, punctuation):
/// recomputes <c>NormalizedName</c> and merges entries that are now exactly the same ("Médoc" and "Medoc").
/// Idempotent: does nothing when everything is already folded.
/// </summary>
public static class OriginRenormalizer
{
    public static async Task RunAsync(AppDbContext db, CancellationToken ct = default)
    {
        var countries = await db.Countries.ToListAsync(ct);
        var regions = await db.Regions.ToListAsync(ct);
        if (countries.All(c => c.NormalizedName == OriginName.Fold(c.Name))
            && regions.All(r => r.NormalizedName == OriginName.Fold(r.Name)))
            return;

        var aliases = await db.OriginAliases.ToListAsync(ct);

        // Countries: same owner and same folded name -> merge into the first.
        foreach (var group in countries.GroupBy(c => (c.OwnerId, Key: OriginName.Fold(c.Name))).Where(g => g.Count() > 1).ToList())
        {
            var keep = group.OrderBy(c => c.Name, StringComparer.Ordinal).First();
            foreach (var drop in group.Where(c => c != keep))
            {
                foreach (var wine in await db.CatalogWines.Where(w => w.CountryId == drop.Id).ToListAsync(ct))
                    wine.CountryId = keep.Id;
                foreach (var region in regions.Where(r => r.CountryId == drop.Id))
                    region.CountryId = keep.Id;
                foreach (var alias in aliases.Where(a => a.CountryId == drop.Id))
                    alias.CountryId = keep.Id;
                countries.Remove(drop);
                db.Countries.Remove(drop);
            }
        }
        await db.SaveChangesAsync(ct);

        // Regions: same country and same folded name -> merge into the first; children and wines follow.
        foreach (var group in regions.GroupBy(r => (r.CountryId, Key: OriginName.Fold(r.Name))).Where(g => g.Count() > 1).ToList())
        {
            var keep = group.OrderBy(r => r.Name, StringComparer.Ordinal).First();
            foreach (var drop in group.Where(r => r != keep))
            {
                foreach (var wine in await db.CatalogWines.Where(w => w.RegionId == drop.Id).ToListAsync(ct))
                    wine.RegionId = keep.Id;
                foreach (var child in regions.Where(r => r.ParentRegionId == drop.Id))
                    child.ParentRegionId = keep.Id;
                foreach (var alias in aliases.Where(a => a.RegionId == drop.Id))
                    alias.RegionId = keep.Id;
            }
        }
        await db.SaveChangesAsync(ct);
        foreach (var group in regions.GroupBy(r => (r.CountryId, Key: OriginName.Fold(r.Name))).Where(g => g.Count() > 1).ToList())
        {
            var keep = group.OrderBy(r => r.Name, StringComparer.Ordinal).First();
            db.Regions.RemoveRange(group.Where(r => r != keep));
            foreach (var r in group.Where(r => r != keep)) regions.Remove(r);
        }
        await db.SaveChangesAsync(ct);

        foreach (var c in countries) c.Renormalize();
        foreach (var r in regions) r.Renormalize();
        foreach (var a in aliases) a.SetName(a.Name);
        await db.SaveChangesAsync(ct);
    }
}
