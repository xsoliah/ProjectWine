using Microsoft.EntityFrameworkCore;
using WineCellar.Domain;

namespace WineCellar.Application.Services;

/// <summary>The user's own list of countries and their (nested) regions (origin master data).</summary>
public class OriginService(IAppDbContext db, ICurrentUser user)
{
    public async Task<IReadOnlyList<CountryDto>> ListAsync(CancellationToken ct = default)
    {
        var countries = await db.Countries.AsNoTracking()
            .Include(c => c.Regions)
            .Where(c => c.OwnerId == user.UserId)
            .ToListAsync(ct);
        var aliases = await db.OriginAliases.AsNoTracking().Where(a => a.OwnerId == user.UserId).ToListAsync(ct);

        // Counts include wines that are only left in the archive (quantity 0): they still reference the origin.
        var ownWines = db.Wines.Where(w => w.OwnerId == user.UserId);
        var winesPerCountry = await ownWines.Where(w => w.Catalog.CountryId != null)
            .GroupBy(w => w.Catalog.CountryId!.Value)
            .Select(g => new { Id = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.Id, x => x.Count, ct);
        var directPerRegion = await ownWines.Where(w => w.Catalog.RegionId != null)
            .GroupBy(w => w.Catalog.RegionId!.Value)
            .Select(g => new { Id = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.Id, x => x.Count, ct);

        return countries
            .OrderBy(c => c.Name, StringComparer.CurrentCultureIgnoreCase)
            .Select(c =>
            {
                var children = c.Regions.Where(r => r.ParentRegionId != null)
                    .ToLookup(r => r.ParentRegionId!.Value);
                int Total(Region r) => directPerRegion.GetValueOrDefault(r.Id) + children[r.Id].Sum(Total);

                return new CountryDto(
                    c.Id,
                    c.Name,
                    winesPerCountry.GetValueOrDefault(c.Id),
                    c.Regions
                        .OrderBy(r => r.Name, StringComparer.CurrentCultureIgnoreCase)
                        .Select(r => new RegionDto(
                            r.Id, r.Name, Total(r), r.ParentRegionId, directPerRegion.GetValueOrDefault(r.Id),
                            AliasesOf(aliases, c.Id, r.Id)))
                        .ToList(),
                    AliasesOf(aliases, c.Id, null));
            })
            .ToList();
    }

    /// <summary>What saving a wine with these names would do. Creates nothing.</summary>
    public async Task<ResolvedOriginDto> ResolveAsync(ResolveOriginRequest request, CancellationToken ct = default)
    {
        var result = await new OriginResolver(db, user)
            .ResolveAsync(request.CountryId, request.Country, request.Region, create: false, ct);
        return new ResolvedOriginDto(
            result.Country?.ToMatch(), result.NewCountry, result.CountrySuggestion?.ToMatch(),
            result.Region?.ToMatch(), result.NewRegion, result.NewRegionParent, result.RegionSuggestion?.ToMatch());
    }

    // ----- Countries -----

    public async Task<OriginRefDto> CreateCountryAsync(SaveOriginRequest request, CancellationToken ct = default)
    {
        var country = new Country { OwnerId = user.UserId };
        country.Rename(request.Name);
        await EnsureCountryNameFreeAsync(country.NormalizedName, country.Name, exceptId: null, ct);

        db.Countries.Add(country);
        await db.SaveChangesAsync(ct);
        return new OriginRefDto(country.Id, country.Name);
    }

    public async Task<OriginRefDto> RenameCountryAsync(Guid id, SaveOriginRequest request, CancellationToken ct = default)
    {
        var country = await FindCountryAsync(id, ct);
        country.Rename(request.Name);
        await EnsureCountryNameFreeAsync(country.NormalizedName, country.Name, exceptId: id, ct);

        await db.SaveChangesAsync(ct);
        return new OriginRefDto(country.Id, country.Name);
    }

    /// <summary>Deletes an unused country together with its (then necessarily unused) regions and aliases.</summary>
    public async Task DeleteCountryAsync(Guid id, CancellationToken ct = default)
    {
        var country = await FindCountryAsync(id, ct);
        var used = await db.Wines.CountAsync(w => w.OwnerId == user.UserId && w.Catalog.CountryId == id, ct);
        if (used > 0)
            throw new ConflictException($"Das Land „{country.Name}“ wird noch von {used} Wein(en) verwendet.");

        db.OriginAliases.RemoveRange(await db.OriginAliases.Where(a => a.CountryId == id).ToListAsync(ct));
        await db.SaveChangesAsync(ct);

        // Children first: the parent link is restricted.
        var regions = await db.Regions.Where(r => r.CountryId == id).ToListAsync(ct);
        db.Regions.RemoveRange(regions.Where(r => r.ParentRegionId != null));
        await db.SaveChangesAsync(ct);

        db.Countries.Remove(country);
        await db.SaveChangesAsync(ct);
    }

    /// <summary>
    /// Moves everything from <paramref name="sourceId"/> to <paramref name="targetId"/> and deletes the source:
    /// regions with the same name are merged, the others move to the target country. The source name becomes an alias.
    /// </summary>
    public async Task<OriginRefDto> MergeCountryAsync(Guid sourceId, Guid targetId, CancellationToken ct = default)
    {
        if (sourceId == targetId) throw new DomainException("Ein Land kann nicht mit sich selbst zusammengeführt werden.");

        var source = await FindCountryAsync(sourceId, ct, withRegions: true);
        var target = await FindCountryAsync(targetId, ct, withRegions: true);

        var wines = await db.Wines
            .Where(w => w.OwnerId == user.UserId && w.Catalog.CountryId == sourceId)
            .ToListAsync(ct);
        var aliases = await db.OriginAliases.Where(a => a.CountryId == sourceId).ToListAsync(ct);

        // Source regions that equal a target region are merged into it; their children and aliases follow.
        var replaced = new Dictionary<Guid, Region>();
        foreach (var region in source.Regions)
        {
            var twin = target.Regions.FirstOrDefault(r => r.NormalizedName == region.NormalizedName);
            if (twin is not null) replaced[region.Id] = twin;
        }

        foreach (var region in source.Regions.ToList())
        {
            if (replaced.TryGetValue(region.Id, out var twin))
            {
                foreach (var wine in wines.Where(w => w.Catalog.RegionId == region.Id))
                    wine.Catalog.RegionId = twin.Id;
                foreach (var alias in aliases.Where(a => a.RegionId == region.Id))
                    alias.RegionId = twin.Id;
                continue;
            }
            region.CountryId = target.Id;
            region.Country = target;
        }
        foreach (var region in source.Regions.Where(r => !replaced.ContainsKey(r.Id)))
        {
            if (region.ParentRegionId is { } pid && replaced.TryGetValue(pid, out var parentTwin))
            {
                region.ParentRegionId = parentTwin.Id;
                region.Parent = parentTwin;
            }
        }
        foreach (var wine in wines)
            wine.Catalog.CountryId = target.Id;
        foreach (var alias in aliases)
            alias.CountryId = target.Id;

        // Keep the old name findable. Replaced regions' names too (their aliases moved above).
        AddAlias(target.Id, regionId: null, source.Name, target.NormalizedName, aliases.Concat(
            await db.OriginAliases.Where(a => a.CountryId == targetId && a.RegionId == null).ToListAsync(ct)));
        foreach (var (sourceRegionId, twin) in replaced)
        {
            var region = source.Regions.First(r => r.Id == sourceRegionId);
            AddAlias(target.Id, twin.Id, region.Name, twin.NormalizedName,
                db.OriginAliases.Local.Where(a => a.CountryId == target.Id && a.RegionId != null));
        }

        // Replaced regions must go after their children were re-pointed.
        await db.SaveChangesAsync(ct);
        db.Regions.RemoveRange(source.Regions.Where(r => replaced.ContainsKey(r.Id)));
        await db.SaveChangesAsync(ct);

        db.Countries.Remove(source);
        await db.SaveChangesAsync(ct);
        return new OriginRefDto(target.Id, target.Name);
    }

    // ----- Regions -----

    public async Task<OriginRefDto> CreateRegionAsync(
        Guid countryId, SaveOriginRequest request, Guid? parentRegionId = null, CancellationToken ct = default)
    {
        var country = await FindCountryAsync(countryId, ct);
        var region = new Region { OwnerId = user.UserId, CountryId = country.Id };
        region.Rename(request.Name);
        await EnsureRegionNameFreeAsync(country, region.NormalizedName, region.Name, exceptId: null, ct);

        if (parentRegionId is { } pid)
        {
            var parent = await FindRegionAsync(pid, ct);
            if (parent.CountryId != country.Id)
                throw new DomainException("Die übergeordnete Region muss zum selben Land gehören.");
            region.ParentRegionId = parent.Id;
        }

        db.Regions.Add(region);
        await db.SaveChangesAsync(ct);
        return new OriginRefDto(region.Id, region.Name);
    }

    public async Task<OriginRefDto> RenameRegionAsync(Guid id, SaveOriginRequest request, CancellationToken ct = default)
    {
        var region = await FindRegionAsync(id, ct);
        region.Rename(request.Name);
        await EnsureRegionNameFreeAsync(region.Country, region.NormalizedName, region.Name, exceptId: id, ct);

        await db.SaveChangesAsync(ct);
        return new OriginRefDto(region.Id, region.Name);
    }

    /// <summary>Moves a region below another region of the same country (null = top level).</summary>
    public async Task<OriginRefDto> SetParentAsync(Guid id, Guid? parentRegionId, CancellationToken ct = default)
    {
        var region = await FindRegionAsync(id, ct);
        if (parentRegionId is null)
        {
            region.ParentRegionId = null;
            region.Parent = null;
        }
        else
        {
            var parent = await FindRegionAsync(parentRegionId.Value, ct);
            if (parent.CountryId != region.CountryId)
                throw new DomainException("Die übergeordnete Region muss zum selben Land gehören.");
            if (await IsSameOrDescendantAsync(parent.Id, of: region.Id, ct))
                throw new DomainException("Eine Region kann nicht unter sich selbst oder einer ihrer Unterregionen liegen.");
            region.ParentRegionId = parent.Id;
            region.Parent = parent;
        }

        await db.SaveChangesAsync(ct);
        return new OriginRefDto(region.Id, region.Name);
    }

    /// <summary>Deletes an unused region together with its (then necessarily unused) sub-regions and aliases.</summary>
    public async Task DeleteRegionAsync(Guid id, CancellationToken ct = default)
    {
        var region = await FindRegionAsync(id, ct);
        var all = await db.Regions.Where(r => r.CountryId == region.CountryId).ToListAsync(ct);
        var subtree = Subtree(all, id);
        var ids = subtree.Select(r => r.Id).ToList();

        var used = await db.Wines.CountAsync(w => w.OwnerId == user.UserId && w.Catalog.RegionId != null && ids.Contains(w.Catalog.RegionId.Value), ct);
        if (used > 0)
            throw new ConflictException($"Die Region „{region.Name}“ wird noch von {used} Wein(en) verwendet.");

        db.OriginAliases.RemoveRange(await db.OriginAliases.Where(a => a.RegionId != null && ids.Contains(a.RegionId.Value)).ToListAsync(ct));
        await db.SaveChangesAsync(ct);

        // Deepest first: the parent link is restricted.
        var depth = subtree.ToDictionary(r => r.Id, r => Depth(all, r));
        foreach (var level in subtree.OrderByDescending(r => depth[r.Id]).GroupBy(r => depth[r.Id]))
        {
            db.Regions.RemoveRange(level);
            await db.SaveChangesAsync(ct);
        }
    }

    /// <summary>
    /// Points all wines of <paramref name="sourceId"/> to <paramref name="targetId"/> (same country), moves its
    /// sub-regions below the target, stores the source name as alias and deletes the source.
    /// </summary>
    public async Task<OriginRefDto> MergeRegionAsync(Guid sourceId, Guid targetId, CancellationToken ct = default)
    {
        if (sourceId == targetId) throw new DomainException("Eine Region kann nicht mit sich selbst zusammengeführt werden.");

        var source = await FindRegionAsync(sourceId, ct);
        var target = await FindRegionAsync(targetId, ct);
        if (source.CountryId != target.CountryId)
            throw new DomainException("Regionen können nur innerhalb desselben Landes zusammengeführt werden.");
        if (await IsSameOrDescendantAsync(target.Id, of: source.Id, ct))
            throw new DomainException("Eine Region kann nicht in eine ihrer eigenen Unterregionen zusammengeführt werden.");

        var wines = await db.Wines
            .Where(w => w.OwnerId == user.UserId && w.Catalog.RegionId == sourceId)
            .ToListAsync(ct);
        foreach (var wine in wines)
            wine.Catalog.RegionId = target.Id;

        var children = await db.Regions.Where(r => r.ParentRegionId == sourceId).ToListAsync(ct);
        foreach (var child in children)
        {
            child.ParentRegionId = target.Id;
            child.Parent = target;
        }

        var aliases = await db.OriginAliases.Where(a => a.RegionId == sourceId).ToListAsync(ct);
        foreach (var alias in aliases)
            alias.RegionId = target.Id;
        AddAlias(target.CountryId, target.Id, source.Name, target.NormalizedName, aliases.Concat(
            await db.OriginAliases.Where(a => a.RegionId == targetId).ToListAsync(ct)));

        await db.SaveChangesAsync(ct);
        db.Regions.Remove(source);
        await db.SaveChangesAsync(ct);
        return new OriginRefDto(target.Id, target.Name);
    }

    // ----- Aliases -----

    public async Task<AliasDto> AddCountryAliasAsync(Guid countryId, SaveOriginRequest request, CancellationToken ct = default)
    {
        var country = await FindCountryAsync(countryId, ct);
        var alias = new OriginAlias { OwnerId = user.UserId, CountryId = country.Id };
        alias.SetName(request.Name);
        await EnsureAliasFreeAsync(alias, ct);
        db.OriginAliases.Add(alias);
        await db.SaveChangesAsync(ct);
        return new AliasDto(alias.Id, alias.Name);
    }

    public async Task<AliasDto> AddRegionAliasAsync(Guid regionId, SaveOriginRequest request, CancellationToken ct = default)
    {
        var region = await FindRegionAsync(regionId, ct);
        var alias = new OriginAlias { OwnerId = user.UserId, CountryId = region.CountryId, RegionId = region.Id };
        alias.SetName(request.Name);
        await EnsureAliasFreeAsync(alias, ct);
        db.OriginAliases.Add(alias);
        await db.SaveChangesAsync(ct);
        return new AliasDto(alias.Id, alias.Name);
    }

    public async Task DeleteAliasAsync(Guid id, CancellationToken ct = default)
    {
        var alias = await db.OriginAliases.FirstOrDefaultAsync(a => a.Id == id && a.OwnerId == user.UserId, ct)
                    ?? throw new NotFoundException("Alias nicht gefunden.");
        db.OriginAliases.Remove(alias);
        await db.SaveChangesAsync(ct);
    }

    // ----- Helpers -----

    private static IReadOnlyList<AliasDto> AliasesOf(IEnumerable<OriginAlias> aliases, Guid countryId, Guid? regionId) =>
        aliases.Where(a => a.CountryId == countryId && a.RegionId == regionId)
            .OrderBy(a => a.Name, StringComparer.CurrentCultureIgnoreCase)
            .Select(a => new AliasDto(a.Id, a.Name))
            .ToList();

    /// <summary>Stores <paramref name="name"/> as alias unless it equals the owner's name or an existing alias.</summary>
    private void AddAlias(Guid countryId, Guid? regionId, string name, string ownerNormalized, IEnumerable<OriginAlias> existing)
    {
        var alias = new OriginAlias { OwnerId = user.UserId, CountryId = countryId, RegionId = regionId };
        alias.SetName(name);
        if (alias.NormalizedName == ownerNormalized || existing.Any(a => a.NormalizedName == alias.NormalizedName)) return;
        db.OriginAliases.Add(alias);
    }

    private async Task EnsureAliasFreeAsync(OriginAlias alias, CancellationToken ct)
    {
        var normalized = alias.NormalizedName;
        var taken = alias.RegionId is null
            ? await db.Countries.AnyAsync(c => c.OwnerId == user.UserId && c.NormalizedName == normalized, ct)
              || await db.OriginAliases.AnyAsync(a => a.OwnerId == user.UserId && a.RegionId == null && a.NormalizedName == normalized, ct)
            : await db.Regions.AnyAsync(r => r.CountryId == alias.CountryId && r.NormalizedName == normalized, ct)
              || await db.OriginAliases.AnyAsync(a => a.CountryId == alias.CountryId && a.RegionId != null && a.NormalizedName == normalized, ct);
        if (taken) throw new ConflictException($"Der Name „{alias.Name}“ ist bereits vergeben.");
    }

    /// <summary>True when <paramref name="candidate"/> is <paramref name="of"/> itself or lies below it.</summary>
    private async Task<bool> IsSameOrDescendantAsync(Guid candidate, Guid of, CancellationToken ct)
    {
        var parents = await db.Regions.Where(r => r.OwnerId == user.UserId)
            .Select(r => new { r.Id, r.ParentRegionId }).ToDictionaryAsync(r => r.Id, r => r.ParentRegionId, ct);
        for (Guid? current = candidate; current is { } id; current = parents.GetValueOrDefault(id))
        {
            if (id == of) return true;
        }
        return false;
    }

    private static List<Region> Subtree(List<Region> all, Guid rootId)
    {
        var result = new List<Region>();
        var queue = new Queue<Guid>([rootId]);
        while (queue.Count > 0)
        {
            var id = queue.Dequeue();
            result.Add(all.First(r => r.Id == id));
            foreach (var child in all.Where(r => r.ParentRegionId == id)) queue.Enqueue(child.Id);
        }
        return result;
    }

    private static int Depth(List<Region> all, Region region)
    {
        var depth = 0;
        for (var p = region.ParentRegionId; p is { } id; p = all.First(r => r.Id == id).ParentRegionId) depth++;
        return depth;
    }

    private async Task<Country> FindCountryAsync(Guid id, CancellationToken ct, bool withRegions = false)
    {
        var query = withRegions ? db.Countries.Include(c => c.Regions) : db.Countries.AsQueryable();
        return await query.FirstOrDefaultAsync(c => c.Id == id && c.OwnerId == user.UserId, ct)
               ?? throw new NotFoundException("Land nicht gefunden.");
    }

    private async Task<Region> FindRegionAsync(Guid id, CancellationToken ct) =>
        await db.Regions.Include(r => r.Country)
            .FirstOrDefaultAsync(r => r.Id == id && r.OwnerId == user.UserId, ct)
        ?? throw new NotFoundException("Region nicht gefunden.");

    private async Task EnsureCountryNameFreeAsync(string normalized, string name, Guid? exceptId, CancellationToken ct)
    {
        var taken = await db.Countries.AnyAsync(
                        c => c.OwnerId == user.UserId && c.NormalizedName == normalized && c.Id != exceptId, ct)
                    || await db.OriginAliases.AnyAsync(
                        a => a.OwnerId == user.UserId && a.RegionId == null && a.NormalizedName == normalized
                             && a.CountryId != exceptId, ct);
        if (taken) throw new ConflictException($"Das Land „{name}“ gibt es bereits.");
    }

    private async Task EnsureRegionNameFreeAsync(Country country, string normalized, string name, Guid? exceptId, CancellationToken ct)
    {
        var taken = await db.Regions.AnyAsync(
                        r => r.CountryId == country.Id && r.NormalizedName == normalized && r.Id != exceptId, ct)
                    || await db.OriginAliases.AnyAsync(
                        a => a.CountryId == country.Id && a.RegionId != null && a.NormalizedName == normalized
                             && a.RegionId != exceptId, ct);
        if (taken) throw new ConflictException($"Die Region „{name}“ gibt es in „{country.Name}“ bereits.");
    }
}

internal static class OriginMatchMapping
{
    public static OriginMatchDto ToMatch(this Country c) => new(c.Id, c.Name);
    public static OriginMatchDto ToMatch(this Region r) => new(r.Id, r.Name);
}
