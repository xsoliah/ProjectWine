namespace WineCellar.Domain;

/// <summary>
/// The social identity of a user: the display name other users see (never the e-mail address) and the two
/// privacy switches. Created lazily; <c>AppUser</c> itself stays untouched.
/// </summary>
public class UserProfile
{
    public const int MinNameLength = 3;
    public const int MaxNameLength = 30;

    public string UserId { get; set; } = string.Empty;
    public string DisplayName { get; private set; } = string.Empty;

    /// <summary>Comparison key (case-insensitive, trimmed); unique.</summary>
    public string NormalizedDisplayName { get; private set; } = string.Empty;

    /// <summary>Friends see the activities of this user.</summary>
    public bool ShareActivity { get; set; } = true;

    /// <summary>Friends see the cellar, racks and wines of this user.</summary>
    public bool ShareCellar { get; set; } = true;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    /// <summary>Validates the name (3-30 characters: letters, digits, space, dot, underscore, hyphen) and sets it.</summary>
    public void SetDisplayName(string? name)
    {
        var clean = CleanName(name);
        DisplayName = clean;
        NormalizedDisplayName = Normalize(clean);
    }

    /// <summary>The trimmed name; throws when it breaks the rules.</summary>
    public static string CleanName(string? name)
    {
        var clean = name?.Trim() ?? string.Empty;
        if (clean.Length is < MinNameLength or > MaxNameLength)
            throw new DomainException($"Der Anzeigename muss {MinNameLength} bis {MaxNameLength} Zeichen lang sein.");
        if (!clean.All(IsAllowed))
            throw new DomainException("Der Anzeigename darf nur Buchstaben, Ziffern, Leerzeichen, Punkt, Unterstrich und Bindestrich enthalten.");
        return clean;
    }

    public static string Normalize(string name) => name.Trim().ToUpperInvariant();

    public static bool IsAllowed(char c) => char.IsLetterOrDigit(c) || c is ' ' or '.' or '_' or '-';
}

public enum FriendshipStatus
{
    Pending,
    Accepted
}

/// <summary>One row per pair of users: an open request or a confirmed friendship.</summary>
public class Friendship
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string RequesterId { get; set; } = string.Empty;
    public string AddresseeId { get; set; } = string.Empty;
    public FriendshipStatus Status { get; set; } = FriendshipStatus.Pending;

    /// <summary>The unordered pair of users; unique, so there is never more than one relation between two users.</summary>
    public string PairKey { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? AcceptedAt { get; set; }

    public static string PairKeyOf(string a, string b) =>
        string.CompareOrdinal(a, b) <= 0 ? $"{a}|{b}" : $"{b}|{a}";

    public static Friendship Request(string requesterId, string addresseeId, DateTime now)
    {
        if (requesterId == addresseeId)
            throw new DomainException("Du kannst dich nicht selbst als Freund hinzufügen.");
        return new Friendship
        {
            RequesterId = requesterId,
            AddresseeId = addresseeId,
            PairKey = PairKeyOf(requesterId, addresseeId),
            CreatedAt = now
        };
    }

    public void Accept(DateTime now)
    {
        Status = FriendshipStatus.Accepted;
        AcceptedAt = now;
    }

    public bool Involves(string userId) => RequesterId == userId || AddresseeId == userId;

    public string OtherUser(string userId) => RequesterId == userId ? AddresseeId : RequesterId;
}

public enum FeedEventKind
{
    Stored,
    Drunk,
    Gifted,
    Sold,
    Tasted
}

/// <summary>
/// An activity of a user (stored, drunk, gifted, sold, tasted) with a snapshot of the wine, so it stays readable when
/// the wine changes or is deleted. Price, counterparty and notes are never stored (privacy by construction).
/// </summary>
public class FeedEvent
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string OwnerId { get; set; } = string.Empty;
    public FeedEventKind Kind { get; set; }
    public int Quantity { get; set; } = 1;
    public double? Rating { get; set; }

    /// <summary>The wine (no FK: the wine may be deleted later).</summary>
    public Guid? WineId { get; set; }

    /// <summary>The archive entry this activity belongs to (removed again when the entry is undone).</summary>
    public Guid? ConsumptionRecordId { get; set; }

    /// <summary>The tasting this activity belongs to (kept in line when the tasting changes or is deleted).</summary>
    public Guid? TastingId { get; set; }

    public string WineName { get; set; } = string.Empty;
    public string? Producer { get; set; }
    public int? Vintage { get; set; }
    public WineType? WineType { get; set; }
    public string? OriginText { get; set; }

    /// <summary>Label image of the wine (id in the owner's image store); served only through a friendship check.</summary>
    public Guid? LabelImageId { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public const int MaxTextLength = 200;
}
