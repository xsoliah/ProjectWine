using WineCellar.Domain;

namespace WineCellar.Application;

// ----- Profile and search -----

/// <summary>The own profile: display name and the two privacy switches. The e-mail address is never part of it.</summary>
public record ProfileDto(string UserId, string DisplayName, bool ShareActivity, bool ShareCellar);

public record UpdateProfileRequest(string? DisplayName, bool ShareActivity, bool ShareCellar);

public enum RelationStatus
{
    None,
    RequestSent,
    RequestReceived,
    Friends
}

/// <summary>A search hit: display name and relation to the searcher, nothing else.</summary>
public record UserSearchResultDto(string UserId, string DisplayName, RelationStatus Status, Guid? FriendshipId);

// ----- Friends -----

public record FriendDto(string UserId, string DisplayName, DateTime Since);

public record FriendRequestDto(Guid Id, string UserId, string DisplayName, DateTime CreatedAt);

public record FriendRequestsDto(IReadOnlyList<FriendRequestDto> Received, IReadOnlyList<FriendRequestDto> Sent);

public record SendFriendRequestRequest(string UserId);

/// <summary>Result of a request: the relation afterwards (both sides asking each other makes friends at once).</summary>
public record FriendRequestResultDto(RelationStatus Status, Guid FriendshipId);

// ----- Feed -----

public record FeedItemDto(
    Guid Id,
    string UserId,
    string DisplayName,
    FeedEventKind Kind,
    int Quantity,
    double? Rating,
    string WineName,
    string? Producer,
    int? Vintage,
    WineType? WineType,
    string? Origin,
    bool HasLabel,
    DateTime CreatedAt);

public record FeedCursorDto(DateTime Before, Guid BeforeId);

public record FeedPageDto(IReadOnlyList<FeedItemDto> Items, FeedCursorDto? NextCursor);

// ----- Friend view (read only) -----

/// <summary>
/// The profile of another user, graded by relation: strangers get name and relation only; friends also the member-since
/// date and (when shared) counts and the cellar.
/// </summary>
public record UserViewDto(
    string UserId,
    string DisplayName,
    RelationStatus Status,
    Guid? FriendshipId,
    bool IsSelf,
    DateTime? MemberSince,
    bool? CellarShared,
    int? BottleCount,
    int? WineCount);

/// <summary>Cellar of a friend: the room (only when set up with placed racks), or else the plain rack list.</summary>
public record FriendCellarDto(CellarRoomDto? Room, IReadOnlyList<RackSummaryDto> Racks);

public record FriendRackWineDto(Guid Id, string Name, string? Producer, int? Vintage, WineType Type, bool HasLabel, int BottleSizeMl, BottleForm? BottleForm);

public record FriendRackSlotDto(int Row, int Column, FriendRackWineDto Wine);

public record FriendRackDto(Guid Id, string Name, int Height, int Width, int Occupied, int Free, IReadOnlyList<FriendRackSlotDto> Slots,
    RackType Type = RackType.Closed, BarrelSize? BarrelSize = null);

/// <summary>A wine of a friend: master data and stock only - no price, notes or archive.</summary>
public record FriendWineDto(
    Guid Id,
    string Name,
    string? Producer,
    int? Vintage,
    WineType Type,
    string? Country,
    string? Region,
    IReadOnlyList<WineGrapeDto> Grapes,
    int BottleSizeMl,
    int Quantity,
    int? DrinkFrom,
    int? DrinkUntil,
    int? DrinkPeak,
    double? DrinkSpread,
    bool HasLabel,
    bool HasBack,
    bool HasBottle,
    BottleForm? BottleForm,
    BottleShape? BottleShape);
