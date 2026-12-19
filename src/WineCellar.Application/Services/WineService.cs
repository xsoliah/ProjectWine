using Microsoft.EntityFrameworkCore;
using WineCellar.Domain;
using static WineCellar.Application.Mapping;

namespace WineCellar.Application.Services;

/// <summary>
/// The user's cellar. Master data lives on the shared <see cref="CatalogWine"/>: creating a wine reuses the catalog
/// wine with the same producer, name, vintage and bottle size; editing changes it for all owners.
/// </summary>
public class WineService(
    IAppDbContext db,
    ICurrentUser user,
    IBarcodeLookup barcodeLookup,
    TimeProvider time,
    FeedPublisher feed,
    CatalogService catalog)
{
    public async Task<IReadOnlyList<WineDto>> ListAsync(WineQuery query, CancellationToken ct = default)
    {
        var wines = WithSlots(db.Wines.AsNoTracking()).Where(w => w.OwnerId == user.UserId);

        if (query.InCellarOnly) wines = wines.Where(w => w.Quantity > 0);
        if (query.Type is { } type) wines = wines.Where(w => w.Catalog.Type == type);

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var term = query.Search.Trim();
            var lower = term.ToLower();
            wines = wines.Where(w =>
                w.Catalog.Name.ToLower().Contains(lower) ||
                (w.Catalog.Producer != null && w.Catalog.Producer.ToLower().Contains(lower)) ||
                (w.Catalog.Region != null && w.Catalog.Region.Name.ToLower().Contains(lower)) ||
                (w.Catalog.Country != null && w.Catalog.Country.Name.ToLower().Contains(lower)) ||
                w.Catalog.Grapes.Any(g => g.GrapeVariety.Name.ToLower().Contains(lower)) ||
                w.Catalog.Barcode == term);
        }

        var result = await wines.OrderBy(w => w.Catalog.Name).ThenBy(w => w.Catalog.Vintage).ToListAsync(ct);
        return result.Select(w => w.ToDto()).ToList();
    }

    public async Task<WineDto> GetAsync(Guid id, CancellationToken ct = default) =>
        (await FindOwnedAsync(id, track: false, ct)).ToDto();

    /// <summary>
    /// Adds a wine to the cellar. An existing catalog wine with the same identity is reused (its master data is only
    /// completed, never overwritten); if the user already has it, the bottles are added to that cellar entry.
    /// </summary>
    public async Task<WineDto> CreateAsync(SaveWineRequest request, CancellationToken ct = default)
    {
        var now = time.GetUtcNow().UtcDateTime;
        var entry = await EnsureCatalogWineAsync(request, ct);

        var wine = await WithSlots(db.Wines).FirstOrDefaultAsync(w => w.OwnerId == user.UserId && w.CatalogWineId == entry.Id, ct);
        if (wine is not null)
        {
            if (request.Quantity > 0)
            {
                wine.AddBottles(request.Quantity);
                feed.RecordStored(wine, request.Quantity);
            }
            await db.SaveChangesAsync(ct);
            return wine.ToDto();
        }

        wine = new Wine { OwnerId = user.UserId, CatalogWineId = entry.Id, Catalog = entry, CreatedAt = now };
        ApplyPersonal(wine, request);
        db.Wines.Add(wine);
        feed.RecordStored(wine, wine.Quantity);
        await db.SaveChangesAsync(ct);
        return wine.ToDto();
    }

    /// <summary>
    /// The catalog wine for the master data of the request: the existing one with the same identity (empty fields are
    /// filled in) or a new one. Not saved yet.
    /// </summary>
    public async Task<CatalogWine> EnsureCatalogWineAsync(SaveWineRequest request, CancellationToken ct = default)
    {
        var now = time.GetUtcNow().UtcDateTime;
        var key = CatalogKey.Of(Clean(request.Producer), request.Name, request.Vintage, request.BottleSizeMl);
        var existing = await db.CatalogWines.FirstOrDefaultAsync(c => c.NormalizedKey == key, ct);

        CatalogWine entry;
        if (existing is null)
        {
            entry = new CatalogWine { CreatedAt = now };
            await ApplyMasterDataAsync(entry, request, onlyEmpty: false, ct);
            entry.Touch(user.UserId, now);
            db.CatalogWines.Add(entry);
        }
        else
        {
            entry = existing;
            await ApplyMasterDataAsync(entry, request, onlyEmpty: true, ct);
        }

        return entry;
    }

    /// <summary>Personal fields go to the cellar entry, master data to the catalog wine (for all owners).</summary>
    public async Task<WineDto> UpdateAsync(Guid id, SaveWineRequest request, CancellationToken ct = default)
    {
        var wine = await FindOwnedAsync(id, track: true, ct);
        if (request.Quantity < wine.Slots.Count)
            throw new DomainException(
                $"Von „{wine.Catalog.Name}“ liegen {wine.Slots.Count} Flasche(n) in Regalfächern. " +
                "Bitte zuerst Flaschen aus den Fächern nehmen, bevor du die Anzahl verringerst.");

        await catalog.EnsureIdentityFreeAsync(wine.Catalog, Clean(request.Producer), request.Name, request.Vintage, request.BottleSizeMl, ct);
        await ApplyMasterDataAsync(wine.Catalog, request, onlyEmpty: false, ct);
        wine.Catalog.Touch(user.UserId, time.GetUtcNow().UtcDateTime);
        ApplyPersonal(wine, request);
        await db.SaveChangesAsync(ct);
        return wine.ToDto();
    }

    /// <summary>Deletes the cellar entry and, via cascade, its archive entries. The catalog wine and its images stay.</summary>
    public async Task DeleteAsync(Guid id, CancellationToken ct = default)
    {
        var wine = await FindOwnedAsync(id, track: true, ct);
        db.Wines.Remove(wine);
        await db.SaveChangesAsync(ct);
    }

    public async Task<WineDto> SetBottleFormAsync(Guid id, SetBottleFormRequest request, CancellationToken ct = default)
    {
        var wine = await FindOwnedAsync(id, track: true, ct);
        wine.Catalog.SetBottleForm(request.BottleForm);
        wine.Catalog.Touch(user.UserId, time.GetUtcNow().UtcDateTime);
        await db.SaveChangesAsync(ct);
        return wine.ToDto();
    }

    public async Task<WineDto> AddBottlesAsync(Guid id, int count, CancellationToken ct = default)
    {
        var wine = await FindOwnedAsync(id, track: true, ct);
        wine.AddBottles(count);
        feed.RecordStored(wine, count);
        await db.SaveChangesAsync(ct);
        return wine.ToDto();
    }

    /// <summary>
    /// Takes bottles out of the cellar and writes the archive entry. Bottles that are not placed in a rack
    /// are used first; if they are not enough, slots of this wine are freed (sorted by rack name, row, column)
    /// and returned as <see cref="ArchiveEntryDto.FreedSlots"/>.
    /// </summary>
    public async Task<ArchiveEntryDto> ConsumeAsync(Guid id, ConsumeRequest request, CancellationToken ct = default)
    {
        var wine = await FindOwnedAsync(id, track: true, ct);
        var date = request.Date ?? DateOnly.FromDateTime(time.GetLocalNow().DateTime);
        var unplaced = wine.Quantity - wine.Slots.Count;
        var toFree = Math.Max(0, request.Quantity - unplaced);

        var record = wine.Consume(
            request.Kind,
            request.Quantity,
            date,
            Clean(request.Counterparty),
            request.Price,
            request.Rating,
            Clean(request.TastingNote));

        var freed = wine.Slots.ToLocations().Take(toFree).ToList();
        var freedIds = freed.Select(f => f.SlotId).ToHashSet();
        db.RackSlots.RemoveRange(wine.Slots.Where(s => freedIds.Contains(s.Id)).ToList());

        db.ConsumptionRecords.Add(record);
        feed.RecordConsumed(wine, record);
        await db.SaveChangesAsync(ct);
        return record.ToDto(wine, freed);
    }

    /// <summary>
    /// Barcode scan: first the user's own cellar, then the shared catalog, then the external database.
    /// </summary>
    public async Task<BarcodeLookupResult> LookupBarcodeAsync(string barcode, CancellationToken ct = default)
    {
        var code = BarcodeNormalizer.Normalize(barcode);

        var existing = await WithSlots(db.Wines.AsNoTracking())
            .Where(w => w.OwnerId == user.UserId && w.Catalog.Barcode == code)
            .OrderByDescending(w => w.Quantity).ThenByDescending(w => w.Catalog.Vintage)
            .FirstOrDefaultAsync(ct);
        if (existing is not null)
            return new BarcodeLookupResult(code, LookupSource.Cellar, existing.ToDto(), null);

        if ((await catalog.FindByBarcodeAsync(code, ct)).FirstOrDefault() is { } known)
            return new BarcodeLookupResult(code, LookupSource.Catalog, null, null, CatalogWine: known);

        var draft = await barcodeLookup.LookupAsync(code, ct);
        if (draft is null)
            return new BarcodeLookupResult(code, LookupSource.None, null, null);

        Guid? draftCountryId = null;
        if (!string.IsNullOrWhiteSpace(draft.Country))
        {
            var resolved = await new OriginResolver(db, user).ResolveAsync(null, draft.Country, null, create: false, ct);
            draftCountryId = resolved.Country?.Id;
        }
        IReadOnlyList<DraftGrapeDto>? draftGrapes = null;
        var grapeNames = GrapeText.Split(draft.Grapes);
        if (grapeNames.Count > 0)
        {
            var known2 = await db.GrapeVarieties.Select(g => new { g.Id, g.NormalizedName }).ToListAsync(ct);
            draftGrapes = grapeNames
                .Select(name => new DraftGrapeDto(name,
                    known2.FirstOrDefault(g => g.NormalizedName == OriginName.Normalize(name))?.Id))
                .ToList();
        }
        return new BarcodeLookupResult(code, LookupSource.External, null, draft, draftCountryId, draftGrapes);
    }

    private void ApplyPersonal(Wine wine, SaveWineRequest r)
    {
        wine.PurchasePrice = r.PurchasePrice;
        wine.Notes = Clean(r.Notes);
        wine.SetQuantity(r.Quantity);
        wine.EnsureValid();
    }

    /// <summary>
    /// Writes the master data of the request to the catalog wine. With <paramref name="onlyEmpty"/> (adding a wine
    /// that is already in the catalog) only fields that are still empty are filled.
    /// </summary>
    private async Task ApplyMasterDataAsync(CatalogWine c, SaveWineRequest r, bool onlyEmpty, CancellationToken ct)
    {
        var barcode = BarcodeNormalizer.NormalizeOrNull(r.Barcode);
        if (!onlyEmpty)
        {
            c.SetIdentity(Clean(r.Producer), r.Name, r.Vintage, r.BottleSizeMl);
            c.Barcode = barcode;
            c.Type = r.Type;
            c.BottleForm = r.BottleForm;
            c.DrinkFrom = r.DrinkFrom;
            c.DrinkUntil = r.DrinkUntil;
            c.DrinkPeak = r.DrinkPeak;
            c.DrinkSpread = r.DrinkSpread;
            c.EnsureValid(time.GetUtcNow().Year);
            await ApplyOriginAsync(c, r, ct);
            await ApplyGrapesAsync(c, r.Grapes, ct);
            return;
        }

        c.Barcode ??= barcode;
        c.BottleForm ??= r.BottleForm;
        if (c.DrinkFrom is null && c.DrinkUntil is null) (c.DrinkFrom, c.DrinkUntil) = (r.DrinkFrom, r.DrinkUntil);
        if (c.DrinkPeak is null) (c.DrinkPeak, c.DrinkSpread) = (r.DrinkPeak, r.DrinkSpread);
        if (c.CountryId is null) await ApplyOriginAsync(c, r, ct);
        if (c.Grapes.Count == 0 && r.Grapes is { Count: > 0 }) await ApplyGrapesAsync(c, r.Grapes, ct);
        c.EnsureValid(time.GetUtcNow().Year);
    }

    /// <summary>Country and region are optional (shared lists), and the region must belong to the country.</summary>
    private async Task ApplyOriginAsync(CatalogWine wine, SaveWineRequest request, CancellationToken ct)
    {
        var (countryId, regionId) = (request.CountryId, request.RegionId);

        // Names instead of ids: reuse similar entries, create what is missing (no manual set-up needed).
        var countryByName = countryId is null && !string.IsNullOrWhiteSpace(request.CountryName);
        var regionByName = regionId is null && !string.IsNullOrWhiteSpace(request.RegionName);
        if (countryByName || regionByName)
        {
            if (regionId is not null)
                throw new DomainException("Region bitte entweder als Auswahl oder als Name angeben.");
            var resolved = await new OriginResolver(db, user).ResolveAsync(
                countryId, request.CountryName, request.RegionName, create: true, ct);
            wine.CountryId = resolved.Country?.Id;
            wine.Country = resolved.Country;
            wine.RegionId = resolved.Region?.Id;
            wine.Region = resolved.Region;
            return;
        }

        if (regionId is not null && countryId is null)
            throw new DomainException("Eine Region kann nur zusammen mit einem Land angegeben werden.");

        Country? country = null;
        if (countryId is { } cid)
        {
            country = await db.Countries.FirstOrDefaultAsync(c => c.Id == cid, ct)
                      ?? throw new NotFoundException("Land nicht gefunden.");
        }

        Region? region = null;
        if (regionId is { } rid)
        {
            region = await db.Regions.FirstOrDefaultAsync(r => r.Id == rid, ct)
                     ?? throw new NotFoundException("Region nicht gefunden.");
            if (region.CountryId != countryId)
                throw new DomainException($"Die Region „{region.Name}“ gehört nicht zum Land „{country!.Name}“.");
        }

        wine.CountryId = country?.Id;
        wine.Country = country;
        wine.RegionId = region?.Id;
        wine.Region = region;
    }

    /// <summary>Grapes come from the shared list; order and shares are validated by the catalog wine.</summary>
    private async Task ApplyGrapesAsync(CatalogWine wine, IReadOnlyList<WineGrapeRequest>? grapes, CancellationToken ct)
    {
        var requested = grapes ?? [];
        var ids = requested.Select(g => g.GrapeId).Distinct().ToList();
        var known = await db.GrapeVarieties.Where(g => ids.Contains(g.Id)).ToDictionaryAsync(g => g.Id, ct);
        if (known.Count != ids.Count) throw new NotFoundException("Rebsorte nicht gefunden.");

        wine.SetGrapes(requested.Select(g => new GrapeShare(g.GrapeId, g.Percent)).ToList());
        foreach (var entry in wine.Grapes) entry.GrapeVariety = known[entry.GrapeVarietyId];
    }

    private static IQueryable<Wine> WithSlots(IQueryable<Wine> wines) =>
        wines.Include(w => w.Slots).ThenInclude(s => s.Rack);

    private async Task<Wine> FindOwnedAsync(Guid id, bool track, CancellationToken ct)
    {
        var query = WithSlots(track ? db.Wines.AsQueryable() : db.Wines.AsNoTracking());
        return await query.FirstOrDefaultAsync(w => w.Id == id && w.OwnerId == user.UserId, ct)
               ?? throw new NotFoundException("Wein nicht gefunden.");
    }
}
