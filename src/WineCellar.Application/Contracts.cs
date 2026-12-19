using WineCellar.Domain;

namespace WineCellar.Application;

public record WineDto(
    Guid Id,
    string? Barcode,
    string Name,
    string? Producer,
    int? Vintage,
    WineType Type,
    OriginRefDto? Country,
    OriginRefDto? Region,
    IReadOnlyList<WineGrapeDto> Grapes,
    bool IsCuvee,
    int BottleSizeMl,
    int Quantity,
    IReadOnlyList<SlotLocationDto> Slots,
    int UnplacedCount,
    int? DrinkFrom,
    int? DrinkUntil,
    decimal? PurchasePrice,
    string? Notes,
    Guid? LabelImageId = null,
    Guid? LabelSourceImageId = null,
    IReadOnlyList<LabelPointDto>? LabelCorners = null,
    Guid? BottleImageId = null,
    BottleShape? BottleShape = null,
    Guid? BackImageId = null,
    BottleForm? BottleForm = null,
    Guid? BackSourceImageId = null,
    IReadOnlyList<LabelPointDto>? BackCorners = null,
    int? DrinkPeak = null,
    double? DrinkSpread = null,
    string? CountryName = null,
    string? RegionName = null,
    Guid? CatalogWineId = null,
    LabelSubmissionDto? Submission = null,
    // After accepting a draft from a shelf photo: bottles that went into the photographed slots / that did not fit.
    int? ShelfPlaced = null,
    int? ShelfNotPlaced = null);

/// <summary>Used for create and update (update replaces all fields, including the bottle count).</summary>
public record SaveWineRequest(
    string? Barcode,
    string Name,
    string? Producer = null,
    int? Vintage = null,
    WineType Type = WineType.Red,
    Guid? CountryId = null,
    Guid? RegionId = null,
    IReadOnlyList<WineGrapeRequest>? Grapes = null,
    int BottleSizeMl = 750,
    int Quantity = 1,
    int? DrinkFrom = null,
    int? DrinkUntil = null,
    decimal? PurchasePrice = null,
    string? Notes = null,
    BottleForm? BottleForm = null,
    int? DrinkPeak = null,
    double? DrinkSpread = null,
    string? CountryName = null,
    string? RegionName = null);

public record WineQuery(string? Search = null, WineType? Type = null, bool InCellarOnly = true);

public record AddBottlesRequest(int Count);

public record ConsumeRequest(
    ConsumptionKind Kind,
    int Quantity = 1,
    DateOnly? Date = null,
    string? Counterparty = null,
    decimal? Price = null,
    double? Rating = null,
    string? TastingNote = null);

public record ArchiveEntryDto(
    Guid Id,
    Guid WineId,
    string WineName,
    string? Producer,
    int? Vintage,
    WineType WineType,
    ConsumptionKind Kind,
    int Quantity,
    DateOnly Date,
    string? Counterparty,
    decimal? Price,
    double? Rating,
    string? TastingNote,
    IReadOnlyList<SlotLocationDto>? FreedSlots = null);

/// <summary>PUT replaces these four fields (null clears them).</summary>
public record UpdateArchiveEntryRequest(
    double? Rating,
    string? TastingNote,
    string? Counterparty,
    decimal? Price);

/// <summary>Prefill data for the "add wine" form, coming from an external barcode database.</summary>
public record WineDraft(
    string? Name,
    string? Producer = null,
    int? Vintage = null,
    WineType? Type = null,
    string? Region = null,
    string? Country = null,
    string? Grapes = null,
    int? BottleSizeMl = null);

public enum LookupSource
{
    /// <summary>The user already owns a wine with this barcode.</summary>
    Cellar,
    /// <summary>Not in the own cellar, but in the shared catalog; <c>CatalogWine</c> can be taken over.</summary>
    Catalog,
    /// <summary>Found in the external database; use <c>Draft</c> to prefill the form.</summary>
    External,
    /// <summary>Unknown barcode: enter the data manually.</summary>
    None
}

/// <param name="DraftCountryId">Own country whose name matches <c>Draft.Country</c> (case-insensitive), if any.</param>
public record BarcodeLookupResult(
    string Barcode,
    LookupSource Source,
    WineDto? ExistingWine,
    WineDraft? Draft,
    Guid? DraftCountryId = null,
    IReadOnlyList<DraftGrapeDto>? DraftGrapes = null,
    CatalogWineDto? CatalogWine = null);

// ----- Origins (countries and regions) -----

public record OriginRefDto(Guid Id, string Name);

/// <param name="WineCount">Wines of this region including its sub-regions.</param>
/// <param name="ParentRegionId">Parent region (same country) or null at the top level.</param>
/// <param name="DirectWineCount">Wines that reference exactly this region.</param>
public record RegionDto(
    Guid Id, string Name, int WineCount, Guid? ParentRegionId = null, int DirectWineCount = 0,
    IReadOnlyList<AliasDto>? Aliases = null);

public record AliasDto(Guid Id, string Name);

/// <summary>A country with its regions (both sorted by name) and how many wines use them (including archived ones).</summary>
public record CountryDto(Guid Id, string Name, int WineCount, IReadOnlyList<RegionDto> Regions, IReadOnlyList<AliasDto>? Aliases = null);

public record SaveOriginRequest(string Name);

public record SetParentRequest(Guid? ParentRegionId);

public record SaveRegionRequest(string Name, Guid? ParentRegionId = null);

/// <summary>Typed names to look up (nothing is created).</summary>
public record ResolveOriginRequest(Guid? CountryId, string? Country, string? Region);

public record OriginMatchDto(Guid Id, string Name);

/// <summary>
/// What saving a wine with these names would do: reuse (Country/Region), create (New...), and what is similar (Suggestion).
/// <c>NewRegionParent</c> is the parent that would be created or reused for a split name like "Bolgheri (Toskana)".
/// </summary>
public record ResolvedOriginDto(
    OriginMatchDto? Country, string? NewCountry, OriginMatchDto? CountrySuggestion,
    OriginMatchDto? Region, string? NewRegion, string? NewRegionParent, OriginMatchDto? RegionSuggestion);

// ----- Statistics -----

public enum StatisticsGrouping
{
    Type,
    Country,
    Region,
    Producer,
    Grape
}

/// <param name="TotalValue">Sum of bottles x purchase price over wines that have a price.</param>
public record StatisticsTotalsDto(int Bottles, int Wines, decimal TotalValue, int WinesWithoutPrice);

/// <param name="Key">Stable id: wine type name, country/region id, normalized producer, "none", "none:{countryId}" or "other".</param>
/// <param name="IsUnknown">"Ohne Angabe" / "Ohne Region" segments.</param>
/// <param name="Children">Only for the "Sonstige" segment: the entries it combines.</param>
public record StatisticsSegmentDto(
    string Key,
    string Label,
    int Bottles,
    int Percent,
    bool IsUnknown = false,
    IReadOnlyList<StatisticsSegmentDto>? Children = null);

/// <param name="Country">Set for the country drill-down (regions of one country).</param>
/// <param name="DrillDown">"cuvee" for the cuvée drill-down (compositions), otherwise null.</param>
public record StatisticsDto(
    StatisticsTotalsDto Totals,
    StatisticsGrouping GroupBy,
    OriginRefDto? Country,
    IReadOnlyList<StatisticsSegmentDto> Segments,
    string? DrillDown = null);

// ----- Grape varieties -----

/// <summary>A grape of a wine, in the wine's order.</summary>
public record WineGrapeDto(Guid Id, string Name, int? Percent);

/// <summary>A grape to store on a wine; the list order is the wine's order.</summary>
public record WineGrapeRequest(Guid GrapeId, int? Percent = null);

/// <summary>A grape suggested by the barcode database, matched to an own variety when the name exists.</summary>
public record DraftGrapeDto(string Name, Guid? GrapeId);

public record GrapeVarietyDto(Guid Id, string Name, int WineCount);

// ----- Wine racks -----

/// <summary>Where one bottle lies: rack, row (1 = top) and column (1 = left).</summary>
public record SlotLocationDto(Guid SlotId, Guid RackId, string RackName, int Row, int Column);

public record RackSummaryDto(Guid Id, string Name, int Height, int Width, int Capacity, int Occupied, int Free,
    RackType Type = RackType.Closed, BarrelSize? BarrelSize = null);

/// <summary>Short info about the wine in a slot.</summary>
/// <summary>Chooses the bottle form of a wine; null = automatic (follows the wine type).</summary>
public record SetBottleFormRequest(BottleForm? BottleForm);

public record RackWineDto(Guid Id, string Name, string? Producer, int? Vintage, WineType Type, Guid? LabelImageId = null, int BottleSizeMl = 750, BottleForm? BottleForm = null);

public record RackSlotDto(Guid Id, int Row, int Column, RackWineDto Wine);

/// <summary>A rack with its occupied slots (free slots are not listed).</summary>
public record RackDto(
    Guid Id,
    string Name,
    int Height,
    int Width,
    int Capacity,
    int Occupied,
    int Free,
    IReadOnlyList<RackSlotDto> Slots,
    RackType Type = RackType.Closed,
    BarrelSize? BarrelSize = null);

/// <summary>Type missing = closed; for a barrel the size replaces height and width.</summary>
public record SaveRackRequest(string Name, int Height, int Width, RackType? Type = null, BarrelSize? BarrelSize = null);

public record PlaceBottleRequest(Guid WineId, int Row, int Column);

public record MoveBottleRequest(Guid RackId, int Row, int Column);

// ----- Placement suggestion -----

/// <summary>A free slot proposed for one bottle.</summary>
public record SuggestedSlotDto(Guid RackId, string RackName, int Row, int Column);

/// <summary>Proposed slots for the requested bottles; <c>Unplaceable</c> bottles find no room.</summary>
public record PlacementSuggestionDto(
    Guid WineId,
    int Requested,
    IReadOnlyList<SuggestedSlotDto> Slots,
    int Unplaceable,
    string Reason);

public record PlaceBottleTarget(Guid RackId, int Row, int Column);

/// <summary>Places several bottles of one wine in one go (all or nothing).</summary>
public record PlaceBottlesRequest(Guid WineId, IReadOnlyList<PlaceBottleTarget> Slots);

// ----- Photo capture and label images -----

public record LabelPointDto(double X, double Y);

/// <summary>Four corners, normalized 0..1: top left, top right, bottom right, bottom left.</summary>
public record SetLabelCornersRequest(IReadOnlyList<LabelPointDto> Corners);

public record CaptureQuotaDto(int Limit, int Used, int Remaining, bool Enabled);

/// <param name="ShelfPhotos">Shelf photos on the server not yet turned into a wine.</param>
public record CaptureCountsDto(int Ready, int Total, int ShelfPhotos = 0);

public record CaptureSummaryDto(
    Guid Id,
    CaptureStatus Status,
    Guid FrontImageId,
    Guid? LabelPreviewImageId,
    string? Name,
    int? Vintage,
    int BottleCount,
    string? Error,
    DateTime CreatedAt,
    CaptureTarget Target = CaptureTarget.Cellar);

public record FieldDto<T>(T Value, Capture.FieldSource Source);

/// <param name="GrapeId">Own grape variety with this name, if any (otherwise offered for creation).</param>
public record CaptureGrapeDto(string Name, int? Percent, Capture.FieldSource Source, Guid? GrapeId);

public record CaptureDetailDto(
    CaptureSummaryDto Summary,
    Guid? BackImageId,
    string? UserNote,
    IReadOnlyList<LabelPointDto>? LabelCorners,
    bool LabelCornersDetected,
    string? ResearchSummary,
    bool NothingFoundOnWeb,
    FieldDto<string>? Name,
    FieldDto<string>? Producer,
    FieldDto<int>? Vintage,
    FieldDto<WineType>? Type,
    FieldDto<string>? Country,
    FieldDto<string>? Region,
    FieldDto<int>? BottleSizeMl,
    FieldDto<int>? DrinkFrom,
    FieldDto<int>? DrinkUntil,
    FieldDto<int>? DrinkPeak,
    FieldDto<double>? DrinkSpread,
    FieldDto<string>? Barcode,
    FieldDto<string>? Notes,
    IReadOnlyList<CaptureGrapeDto> Grapes,
    IReadOnlyList<Capture.WebSource> Sources,
    Guid? CountryId,
    Guid? RegionId,
    WineDto? ExistingWine,
    Guid? BottleImageId = null,
    BottleShape? BottleShape = null,
    FieldDto<double>? AlcoholPercent = null,
    CatalogWineDto? CatalogMatch = null);

/// <summary>
/// Adjusts the bottle: a new <c>Outline</c> on the original photo (optional; the profile follows it) and the
/// label placement relative to the bottle. Confirms the bottle (clears "Flasche prüfen").
/// </summary>
public record SetBottleShapeRequest(IReadOnlyList<LabelPointDto>? Outline, BottleLabelPlacement? Label);

/// <summary>Either <c>WineId</c> (the wine just created from the form) or <c>AddToWineId</c> (+ optional count).</summary>
public record AcceptCaptureRequest(Guid? WineId = null, Guid? AddToWineId = null, int? Count = null);

// ----- Shelf photos (quick capture in the cellar) -----

public record ShelfSlotDto(int Row, int Column);

/// <summary>Status for the list: Open (nothing started) or the state of the research draft.</summary>
public enum ShelfPhotoState { Open, Researching, Ready, Failed }

public record ShelfPhotoDto(
    Guid Id,
    Guid ClientId,
    Guid? RackId,
    string? RackName,
    IReadOnlyList<ShelfSlotDto> Slots,
    int BottleCount,
    Guid FrontImageId,
    Guid? BackImageId,
    string? Barcode,
    DateTime CapturedAt,
    ShelfPhotoState State,
    Guid? DraftId,
    string? Name,
    int? Vintage,
    string? Error);

public record StartShelfResearchRequest(IReadOnlyList<Guid>? Ids);

/// <param name="Started">Shelf photos whose research was started.</param>
/// <param name="NotStarted">Selected shelf photos left open (daily limit).</param>
public record StartShelfResearchResultDto(IReadOnlyList<ShelfPhotoDto> Started, int NotStarted, string? Message);

/// <summary>The wine (catalog entry; own wines have one too) the photographed bottles belong to.</summary>
public record AssignShelfPhotoRequest(Guid CatalogWineId);

/// <param name="NotPlaced">Bottles whose recorded slot was taken meanwhile; they stay not placed.</param>
public record ShelfPlacementResultDto(WineDto Wine, int Placed, int NotPlaced);

// ----- Cellar room -----

public record RackPlacementDto(int X, int Z, int Rotation, int ElevationCm = 0);

/// <summary>Compact occupancy of one slot for the room view (no wine details).</summary>
public record RoomSlotDto(int Row, int Column, WineType Type);

public record RoomRackDto(
    Guid Id,
    string Name,
    int Height,
    int Width,
    int Occupied,
    int Free,
    RackPlacementDto? Placement,
    IReadOnlyList<RoomSlotDto> Slots,
    RackType Type = RackType.Closed,
    BarrelSize? BarrelSize = null);

public record RoomDoorDto(int Wall, int OffsetCm);

public record CellarRoomDto(int WidthCm, int DepthCm, int HeightCm, IReadOnlyList<RoomRackDto> Racks, RoomDoorDto? Door = null);

public record SaveCellarRoomRequest(int WidthCm, int DepthCm, int HeightCm);

public record PlaceRackRequest(int X, int Z, int Rotation, int ElevationCm = 0);

public record SetDoorRequest(int Wall, int OffsetCm);

// ----- Tasting book -----

public record TastingGrapeDto(Guid Id, string Name, int? Percent = null);

public record TastingDto(
    Guid Id,
    string? Producer,
    string? Name,
    int? Vintage,
    decimal? AlcoholPercent,
    WineType? Type,
    IReadOnlyList<TastingGrapeDto> Grapes,
    double? Rating,
    string? Note,
    DateTime TastedAt,
    DateTime CreatedAt,
    Guid? CatalogWineId = null,
    Guid? LabelImageId = null,
    TastingEntrySource Source = TastingEntrySource.Tasting,
    Guid? ArchiveEntryId = null);

/// <summary>
/// Where a tasting book entry comes from: recorded directly, or derived (read-only) from a bottle drunk from the cellar.
/// For <see cref="TastingEntrySource.Cellar"/> the <c>Id</c> is the archive entry's id; it is edited through the archive.
/// </summary>
public enum TastingEntrySource { Tasting, Cellar }

/// <summary>
/// Create and update (update replaces all fields). <c>TastedAt</c> is a UTC instant, null = now.
/// <c>FromCaptureId</c> (create only) takes over a finished photo draft with the target "tasting".
/// </summary>
public record SaveTastingRequest(
    string? Producer = null,
    string? Name = null,
    int? Vintage = null,
    decimal? AlcoholPercent = null,
    WineType? Type = null,
    IReadOnlyList<WineGrapeRequest>? Grapes = null,
    double? Rating = null,
    string? Note = null,
    DateTime? TastedAt = null,
    Guid? FromCaptureId = null,
    Guid? CatalogWineId = null);

public enum TastingSuggestionSource { Tasting, Cellar, Archive, Catalog }

/// <summary>A known wine matching the typed text; the fields prefill the tasting form.</summary>
public record TastingSuggestionDto(
    string? Producer,
    string? Name,
    int? Vintage,
    decimal? AlcoholPercent,
    WineType? Type,
    IReadOnlyList<TastingGrapeDto> Grapes,
    TastingSuggestionSource Source,
    double Score,
    Guid? CatalogWineId = null,
    Guid? LabelImageId = null);

/// <summary>A grape named by the AI search, with its share when known.</summary>
public record TastingLookupGrape(string Name, int? Percent);

/// <summary>The typed wine text of "search with AI".</summary>
public record TastingLookupRequest(string? Text);

/// <summary>A wine identified from typed text by the research agent; grapes by name (matched to own varieties when saved).</summary>
public record TastingLookupDto(
    string? Producer,
    string? Name,
    int? Vintage,
    decimal? AlcoholPercent,
    WineType? Type,
    IReadOnlyList<TastingLookupGrape> Grapes,
    string? Summary);

// ----- Shared wine catalog -----

/// <summary>
/// A wine of the shared catalog (master data only). <c>OwnWineId</c>/<c>OwnQuantity</c> describe the caller's own
/// cellar entry, if any; <c>Score</c> is the similarity to the search (1 = exact).
/// </summary>
public record CatalogWineDto(
    Guid Id,
    string? Barcode,
    string Name,
    string? Producer,
    int? Vintage,
    WineType Type,
    OriginRefDto? Country,
    OriginRefDto? Region,
    IReadOnlyList<WineGrapeDto> Grapes,
    int BottleSizeMl,
    BottleForm? BottleForm,
    int? DrinkFrom,
    int? DrinkUntil,
    Guid? LabelImageId,
    Guid? OwnWineId,
    int OwnQuantity,
    double Score = 1);

/// <summary>Takes a catalog wine into the own cellar (or adds bottles when it is already there).</summary>
public record AddToCellarRequest(int Quantity = 1, decimal? PurchasePrice = null, string? Notes = null);

/// <summary>Result of submitting a label: whether it is now the catalog's label, and the scores compared.</summary>
public record LabelSubmissionDto(bool Accepted, int? Score, int? PreviousScore, string Message);

/// <summary>An entry on the watchlist with the catalog wine it names.</summary>
public record WatchlistEntryDto(Guid Id, CatalogWineDto Wine, string? Note, DateTime CreatedAt);

/// <summary>
/// Puts a wine on the watchlist: an existing catalog wine (CatalogWineId) or new master data (Wine, creates or reuses the
/// catalog wine). With FromCaptureId a finished photo draft with target "Merkliste" is taken over and removed.
/// </summary>
public record AddToWatchlistRequest(Guid? CatalogWineId = null, SaveWineRequest? Wine = null, string? Note = null, Guid? FromCaptureId = null);

public record UpdateWatchlistNoteRequest(string? Note);
