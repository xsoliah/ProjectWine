using System.Reflection;
using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using Reqnroll;
using WineCellar.Application;
using WineCellar.Application.Services;
using WineCellar.Domain;
using WineCellar.Infrastructure;
using WineCellar.Specs.Support;

namespace WineCellar.Specs.Steps;

/// <summary>Steps for profile, friends, feed and the read-only friend view. Users are named by their user id.</summary>
[Binding]
public partial class SocialSteps(TestWorld world)
{
    private ProfileDto? _profile;
    private IReadOnlyList<UserSearchResultDto> _search = [];
    private UserViewDto? _view;
    private FriendCellarDto? _cellar;
    private FriendWineDto? _wine;
    private IReadOnlyList<FriendDto> _friends = [];
    private string? _newUserId;
    private readonly List<FeedPageDto> _pages = [];

    // ----- helpers -----

    /// <summary>Makes sure the user exists (with a profile) without changing who is logged in.</summary>
    private async Task EnsureUserAsync(string userId)
    {
        var previous = world.User.UserId;
        await world.LoginAsync(userId);
        world.User.UserId = previous;
    }

    /// <summary>Runs the action as another user and returns to the current one afterwards.</summary>
    private async Task AsAsync(string userId, Func<Task> action)
    {
        var previous = world.User.UserId;
        await world.LoginAsync(userId);
        try
        {
            await action();
        }
        finally
        {
            world.User.UserId = previous;
        }
    }

    private async Task<Guid?> RequestIdAsync(string a, string b) =>
        await world.Db.Friendships.AsNoTracking()
            .Where(f => f.PairKey == Friendship.PairKeyOf(a, b))
            .Select(f => (Guid?)f.Id)
            .FirstOrDefaultAsync();

    private async Task BefriendAsync(string a, string b)
    {
        Guid id = default;
        await AsAsync(a, async () => id = (await world.Friends.SendRequestAsync(b)).FriendshipId);
        await AsAsync(b, async () => await world.Friends.AcceptAsync(id));
    }

    private async Task SetProfileAsync(string userId, string? name = null, bool? shareActivity = null, bool? shareCellar = null) =>
        await AsAsync(userId, async () =>
        {
            var p = await world.Profiles.GetAsync();
            await world.Profiles.UpdateAsync(new UpdateProfileRequest(name, shareActivity ?? p.ShareActivity, shareCellar ?? p.ShareCellar));
        });

    private static RelationStatus ParseStatus(string text) => text switch
    {
        "keine Beziehung" => RelationStatus.None,
        "Anfrage gesendet" => RelationStatus.RequestSent,
        "Anfrage erhalten" => RelationStatus.RequestReceived,
        "befreundet" => RelationStatus.Friends,
        _ => throw new ArgumentException($"Unbekannter Status '{text}'")
    };

    private static FeedEventKind ParseKind(string text) => text switch
    {
        "eingelagert" => FeedEventKind.Stored,
        "getrunken" => FeedEventKind.Drunk,
        "verschenkt" => FeedEventKind.Gifted,
        "verkauft" => FeedEventKind.Sold,
        "verkostet" => FeedEventKind.Tasted,
        _ => throw new ArgumentException($"Unbekannte Art '{text}'")
    };

    private static List<string> Quoted(string text) => QuotedRegex().Matches(text).Select(m => m.Groups[1].Value).ToList();

    [GeneratedRegex("\"([^\"]*)\"")]
    private static partial Regex QuotedRegex();

    private async Task<Guid> WineIdAsync(string ownerId, string name) =>
        await world.Db.Wines.Where(w => w.OwnerId == ownerId && w.Catalog.Name == name).Select(w => w.Id).SingleAsync();

    private async Task StoreWineAsync(string userId, string name, int quantity = 1) =>
        await AsAsync(userId, async () => await world.SeedWineAsync(name, quantity));

    // ----- Profile: Given -----

    [Given(@"^""([^""]*)"" hat den Anzeigenamen ""([^""]*)""$")]
    public async Task GivenDisplayName(string userId, string name)
    {
        await EnsureUserAsync(userId);
        await SetProfileAsync(userId, name);
    }

    [Given(@"^""([^""]*)"" hat den Anzeigenamen ""([^""]*)"" und die E-Mail-Adresse ""([^""]*)""$")]
    public async Task GivenDisplayNameAndEmail(string userId, string name, string email)
    {
        await EnsureUserAsync(userId);
        var user = await world.Db.Users.SingleAsync(u => u.Id == userId);
        user.Email = email;
        user.NormalizedEmail = email.ToUpperInvariant();
        await world.Db.SaveChangesAsync();
        await SetProfileAsync(userId, name);
    }

    [Given(@"^es gibt (\d+) Nutzer mit dem Anzeigenamen ""([^""]*)""$")]
    public async Task GivenManyUsers(int count, string prefix)
    {
        var me = world.User.UserId;
        for (var i = 1; i <= count; i++)
        {
            await world.LoginAsync($"viele{i}");
            await SetProfileAsync($"viele{i}", $"{prefix} {i}");
        }
        world.User.UserId = me;
    }

    [Given(@"^""([^""]*)"" hat ""(Aktivitäten teilen|Keller für Freunde sichtbar)"" (ausgeschaltet|eingeschaltet)$")]
    public async Task GivenSwitch(string userId, string setting, string state) =>
        await SetProfileAsync(userId,
            shareActivity: setting == "Aktivitäten teilen" ? state == "eingeschaltet" : null,
            shareCellar: setting == "Keller für Freunde sichtbar" ? state == "eingeschaltet" : null);

    [When(@"^ich ""(Aktivitäten teilen|Keller für Freunde sichtbar)"" ausschalte$")]
    public async Task WhenSwitchOff(string setting) =>
        await GivenSwitch(world.User.UserId, setting, "ausgeschaltet");

    // ----- Profile: When / Then -----

    [When(@"^ich mein Profil abrufe$")]
    public async Task WhenProfile() => _profile = await world.Profiles.GetAsync();

    [When(@"^ich meinen Anzeigenamen auf ""([^""]*)"" ändere$")]
    public async Task WhenRename(string name)
    {
        var current = await world.Profiles.GetAsync();
        await world.TryAsync(async () =>
            await world.Profiles.UpdateAsync(new UpdateProfileRequest(name, current.ShareActivity, current.ShareCellar)));
    }

    [When(@"^für einen neuen Nutzer ein Profil aus der Adresse ""([^""]*)"" angelegt wird$")]
    public async Task WhenProvision(string email)
    {
        _newUserId = "neu";
        world.Db.Users.Add(new AppUser { Id = _newUserId, UserName = email, NormalizedUserName = email.ToUpperInvariant(), Email = email });
        await world.Db.SaveChangesAsync();
        await world.Profiles.EnsureAsync(_newUserId, email);
    }

    [Then(@"^heißt der neue Nutzer ""([^""]*)""$")]
    public async Task ThenNewName(string name) =>
        Assert.Equal(name, (await world.Db.UserProfiles.SingleAsync(p => p.UserId == _newUserId)).DisplayName);

    [Then(@"^die Adresse ""([^""]*)"" wird niemandem angezeigt$")]
    public async Task ThenEmailHidden(string email)
    {
        // Neither searchable nor part of any profile data.
        Assert.Empty(await world.Profiles.SearchAsync(email));
        var profile = JsonSerializer.Serialize(await world.Db.UserProfiles.AsNoTracking().ToListAsync());
        Assert.DoesNotContain(email, profile, StringComparison.OrdinalIgnoreCase);
    }

    [Then(@"^(?:habe ich|ich habe) den Anzeigenamen ""([^""]*)""$")]
    public async Task ThenDisplayName(string name) =>
        Assert.Equal(name, (await world.Profiles.GetAsync()).DisplayName);

    [Then(@"^die Datenschutz-Einstellungen ""Aktivitäten teilen"" und ""Keller für Freunde sichtbar"" sind eingeschaltet$")]
    public void ThenDefaultsOn()
    {
        Assert.True(_profile!.ShareActivity);
        Assert.True(_profile.ShareCellar);
    }

    [Then(@"^ist ""(Aktivitäten teilen|Keller für Freunde sichtbar)"" (ausgeschaltet|eingeschaltet)$")]
    public void ThenSwitch(string setting, string state)
    {
        var actual = setting == "Aktivitäten teilen" ? _profile!.ShareActivity : _profile!.ShareCellar;
        Assert.Equal(state == "eingeschaltet", actual);
    }

    [When(@"^ich nach Nutzern mit ""([^""]*)"" suche$")]
    public async Task WhenSearch(string query) => _search = await world.Profiles.SearchAsync(query);

    [Then(@"^enthält das Suchergebnis ""([^""]*)"" mit Status ""([^""]*)""$")]
    public void ThenSearchHit(string name, string status)
    {
        var hit = Assert.Single(_search, h => h.DisplayName == name);
        Assert.Equal(ParseStatus(status), hit.Status);
    }

    [Then(@"^enthält das Suchergebnis nicht ""([^""]*)""$")]
    public void ThenSearchMiss(string name) => Assert.DoesNotContain(_search, h => h.DisplayName == name);

    [Then(@"^liefert die Suche keine Treffer$")]
    public void ThenNoHits() => Assert.Empty(_search);

    [Then(@"^die Suche verlangt mindestens 2 Zeichen$")]
    public void ThenMinLength() => Assert.Equal(2, ProfileService.MinSearchLength);

    [Then(@"^die Suche nach ""([^""]*)"" liefert ebenfalls keine Treffer$")]
    public async Task ThenSearchEmpty(string query) => Assert.Empty(await world.Profiles.SearchAsync(query));

    [Then(@"^liefert die Suche genau (\d+) Treffer$")]
    public void ThenHitCount(int count) => Assert.Equal(count, _search.Count);

    [Then(@"^zeigt die Suche nach ""([^""]*)"" bei ""([^""]*)"" ""([^""]*)""$")]
    public async Task ThenSearchStatus(string query, string name, string status)
    {
        var hits = await world.Profiles.SearchAsync(query);
        Assert.Equal(ParseStatus(status), Assert.Single(hits, h => h.DisplayName == name).Status);
    }

    [Then(@"^steht bei mir bei ""([^""]*)"" ""([^""]*)""$")]
    public async Task ThenMyStatus(string name, string status) => await ThenSearchStatus(name, name, status);

    [Then(@"^bei mir steht bei ""([^""]*)"" ""([^""]*)""$")]
    public async Task ThenMyStatus2(string name, string status) => await ThenSearchStatus(name, name, status);

    // ----- Friend requests -----

    [Given(@"^""([^""]*)"" und ""([^""]*)"" sind befreundet$")]
    public async Task GivenFriends(string a, string b)
    {
        await EnsureUserAsync(a);
        await EnsureUserAsync(b);
        await BefriendAsync(a, b);
    }

    [When(@"^""([^""]*)"" und ""([^""]*)"" Freunde werden$")]
    public async Task WhenBecomeFriends(string a, string b) => await BefriendAsync(a, b);

    [Given(@"^""([^""]*)"" hat ""([^""]*)"" eine Freundschaftsanfrage gesendet$")]
    public async Task GivenRequest(string from, string to)
    {
        await EnsureUserAsync(to);
        await AsAsync(from, async () => await world.Friends.SendRequestAsync(to));
    }

    [Given(@"^""([^""]*)"" lehnt die Anfrage von ""([^""]*)"" ab$")]
    public async Task GivenDecline(string addressee, string from) =>
        await AsAsync(addressee, async () => await world.Friends.DeclineAsync((await RequestIdAsync(from, addressee))!.Value));

    [When(@"^ich ""([^""]*)"" eine Freundschaftsanfrage sende$")]
    public async Task WhenSend(string userId) =>
        await world.TryAsync(async () => await world.Friends.SendRequestAsync(userId));

    [When(@"^ich mich selbst als Freund hinzufüge$")]
    public async Task WhenSelf() =>
        await world.TryAsync(async () => await world.Friends.SendRequestAsync(world.User.UserId));

    [When(@"^ich die Anfrage von ""([^""]*)"" (annehme|ablehne|zurückziehe)$")]
    public async Task WhenAnswerMine(string from, string action) => await WhenAnswer(from, world.User.UserId, action);

    [When(@"^ich die Anfrage von ""([^""]*)"" an ""([^""]*)"" (annehme|ablehne|zurückziehe)$")]
    public async Task WhenAnswer(string from, string to, string action)
    {
        var id = await RequestIdAsync(from, to) ?? Guid.NewGuid();
        await world.TryAsync(async () =>
        {
            switch (action)
            {
                case "annehme": await world.Friends.AcceptAsync(id); break;
                case "ablehne": await world.Friends.DeclineAsync(id); break;
                default: await world.Friends.WithdrawAsync(id); break;
            }
        });
    }

    [When(@"^ich meine Anfrage an ""([^""]*)"" zurückziehe$")]
    public async Task WhenWithdraw(string to) =>
        await world.TryAsync(async () => await world.Friends.WithdrawAsync((await RequestIdAsync(world.User.UserId, to))!.Value));

    [When(@"^ich die Freundschaft mit ""([^""]*)"" beende$")]
    public async Task WhenEnd(string userId) =>
        await world.TryAsync(async () => await world.Friends.RemoveFriendAsync(userId));

    [When(@"^ich meine Freundesliste abrufe$")]
    public async Task WhenFriends() => _friends = await world.Friends.ListAsync();

    [Then(@"^besteht eine offene Anfrage von mir an ""([^""]*)""$")]
    public async Task ThenOpenRequest(string name) =>
        Assert.Contains((await world.Friends.RequestsAsync()).Sent, r => r.DisplayName == name);

    [Then(@"^steht unter den erhaltenen Anfragen ""([^""]*)""$")]
    public async Task ThenReceived(string name) =>
        Assert.Contains((await world.Friends.RequestsAsync()).Received, r => r.DisplayName == name);

    [Then(@"^habe ich genau (\d+) gesendete Anfrage$")]
    public async Task ThenSentCount(int count) => Assert.Equal(count, (await world.Friends.RequestsAsync()).Sent.Count);

    [Then(@"^habe ich keine gesendeten Anfragen$")]
    public async Task ThenNoSent() => Assert.Empty((await world.Friends.RequestsAsync()).Sent);

    [Then(@"^habe ich keine erhaltenen Anfragen$")]
    public async Task ThenNoReceived() => Assert.Empty((await world.Friends.RequestsAsync()).Received);

    [Then(@"^sind ""([^""]*)"" und ""([^""]*)"" Freunde$")]
    public async Task ThenFriends(string a, string b)
    {
        await AsAsync(a, async () => Assert.Contains(await world.Friends.ListAsync(), f => f.UserId == b));
        await AsAsync(b, async () => Assert.Contains(await world.Friends.ListAsync(), f => f.UserId == a));
    }

    [Then(@"^es gibt zwischen ""([^""]*)"" und ""([^""]*)"" genau (\d+) Beziehung$")]
    public async Task ThenRelationCount(string a, string b, int count) =>
        Assert.Equal(count, await world.Db.Friendships.CountAsync(f => f.PairKey == Friendship.PairKeyOf(a, b)));

    [Then(@"^besteht zwischen ""([^""]*)"" und ""([^""]*)"" keine Beziehung$")]
    public async Task ThenNoRelation(string a, string b) => await ThenRelationCount(a, b, 0);

    [Then(@"^besteht zwischen ""([^""]*)"" und ""([^""]*)"" weiterhin eine offene Anfrage$")]
    public async Task ThenStillOpen(string a, string b) =>
        Assert.Equal(FriendshipStatus.Pending,
            (await world.Db.Friendships.AsNoTracking().SingleAsync(f => f.PairKey == Friendship.PairKeyOf(a, b))).Status);

    [Then(@"^steht in meiner Freundesliste ""([^""]*)""$")]
    public async Task ThenInFriendList(string name) => Assert.Contains(await world.Friends.ListAsync(), f => f.DisplayName == name);

    [Then(@"^lautet die Reihenfolge ""([^""]*)""$")]
    public void ThenOrder(string names) => Assert.Equal(names, string.Join(", ", _friends.Select(f => f.DisplayName)));

    [Then(@"^ist meine Freundesliste leer$")]
    public async Task ThenFriendsEmpty() => Assert.Empty(await world.Friends.ListAsync());

    [Then(@"^ich habe keine Freunde$")]
    public async Task ThenNoFriends() => Assert.Empty(await world.Friends.ListAsync());

    [Then(@"^zeigt mir das Profil von ""([^""]*)"" nur den Anzeigenamen ""([^""]*)"" und die Beziehung ""([^""]*)""$")]
    public async Task ThenOnlyNameAndRelation(string userId, string name, string status)
    {
        _view = await world.FriendCellars.GetUserAsync(userId);
        AssertOnlyName(name, status);
    }

    // ----- Account deletion -----

    [When(@"^das Konto von ""([^""]*)"" gelöscht wird$")]
    public async Task WhenDeleteAccount(string userId)
    {
        await world.Cleanup.RemoveSocialDataAsync(userId);
        world.Db.Users.Remove(await world.Db.Users.SingleAsync(u => u.Id == userId));
        await world.Db.SaveChangesAsync();
    }

    [Then(@"^ist von ""([^""]*)"" nichts mehr gespeichert$")]
    public async Task ThenNothingLeft(string userId)
    {
        Assert.False(await world.Db.UserProfiles.AnyAsync(p => p.UserId == userId));
        Assert.False(await world.Db.Friendships.AnyAsync(f => f.RequesterId == userId || f.AddresseeId == userId));
        Assert.False(await world.Db.FeedEvents.AnyAsync(e => e.OwnerId == userId));
    }

    // ----- Activities: Given -----

    [Given(@"^""([^""]*)"" hat Wein ""([^""]*)"" eingelagert$")]
    public async Task GivenStored(string userId, string wine)
    {
        await EnsureUserAsync(userId);
        await StoreWineAsync(userId, wine);
    }

    [Given(@"^ich habe Wein ""([^""]*)"" eingelagert$")]
    public async Task GivenIStored(string wine) => await world.SeedWineAsync(wine, 1);

    [Given(@"^""([^""]*)"" hat (gestern|heute) Wein ""([^""]*)"" (getrunken|eingelagert)$")]
    public async Task GivenActivityAt(string userId, string day, string wine, string what)
    {
        await EnsureUserAsync(userId);
        await AsAsync(userId, async () =>
        {
            var created = await world.SeedWineAsync(wine, 2);
            if (what == "getrunken")
                await world.Wines.ConsumeAsync(created.Id, new ConsumeRequest(ConsumptionKind.Drunk, 1));
        });
        // Place the activity in time; the "stored" activity of a drunk wine is old and not part of the scenario's feed.
        var when = DateTime.UtcNow.AddDays(day == "gestern" ? -1 : 0);
        var wanted = what == "getrunken" ? FeedEventKind.Drunk : FeedEventKind.Stored;
        foreach (var e in await world.Db.FeedEvents.Where(e => e.OwnerId == userId && e.WineName == wine).ToListAsync())
        {
            if (e.Kind == wanted) e.CreatedAt = when;
            else world.Db.FeedEvents.Remove(e);
        }
        await world.Db.SaveChangesAsync();
    }

    [Given(@"^""([^""]*)"" hat (\d+) Aktivitäten$")]
    public async Task GivenMany(string userId, int count)
    {
        await EnsureUserAsync(userId);
        await AsAsync(userId, async () =>
        {
            for (var i = 1; i <= count; i++)
                await world.Wines.CreateAsync(new SaveWineRequest(Barcode: null, Name: $"Wein {i}", Quantity: 1));
        });
    }

    [Given(@"^der Wein ""([^""]*)"" ist mit Einkaufspreis und Notizen versehen$")]
    public async Task GivenPrivateData(string name)
    {
        var wine = await world.FindWineAsync(name);
        await world.Wines.UpdateAsync(wine.Id, new SaveWineRequest(
            wine.Barcode, wine.Name, wine.Producer, wine.Vintage, wine.Type, Quantity: wine.Quantity,
            PurchasePrice: 99.5m, Notes: "Nur für mich: Geheimtipp"));
    }

    [Given(@"^""([^""]*)"" hat Etiketten- und Rückseitenbild für ""([^""]*)""$")]
    public async Task GivenImages(string userId, string name)
    {
        await EnsureUserAsync(userId);
        await StoreWineAsync(userId, name, 2);
        var wine = await world.Db.Wines.SingleAsync(w => w.OwnerId == userId && w.Catalog.Name == name);
        var (photo, _) = TestImages.LabelPhoto();
        var label = new StoredImage { OwnerId = userId, ContentType = "image/png", Data = photo };
        var back = new StoredImage { OwnerId = userId, ContentType = "image/png", Data = photo };
        var source = new StoredImage { OwnerId = userId, ContentType = "image/png", Data = photo };
        world.Db.StoredImages.AddRange(label, back, source);
        wine.Catalog.LabelSourceImageId = source.Id;
        wine.Catalog.LabelImageId = label.Id;
        wine.Catalog.BackImageId = back.Id;
        await world.Db.SaveChangesAsync();
    }

    // ----- Activities: Then -----

    [Then(@"^gibt es genau diese Aktivitäten von ""([^""]*)"":$")]
    public async Task ThenExactEvents(string userId, Table table)
    {
        var events = await EventsOfAsync(userId);
        Assert.Equal(table.RowCount, events.Count);
        AssertContainsRows(events, table);
    }

    [Then(@"^enthalten die Aktivitäten von ""([^""]*)"" einen Eintrag:$")]
    public async Task ThenEventsContain(string userId, Table table) =>
        AssertContainsRows(await EventsOfAsync(userId), table);

    [Then(@"^gibt es keine Aktivit(?:ät|äten) von ""([^""]*)""$")]
    public async Task ThenNoEvents(string userId) => Assert.Empty(await EventsOfAsync(userId));

    [Then(@"^gibt es genau (\d+) Aktivit(?:ät|äten) von ""([^""]*)""$")]
    public async Task ThenEventCount(int count, string userId) => Assert.Equal(count, (await EventsOfAsync(userId)).Count);

    [Then(@"^gibt es keine Aktivität ""([^""]*)"" von ""([^""]*)""$")]
    public async Task ThenNoEventOfKind(string kind, string userId) =>
        Assert.DoesNotContain(await EventsOfAsync(userId), e => e.Kind == ParseKind(kind));

    [Then(@"^die Aktivität ""([^""]*)"" hat ein Etikettenbild$")]
    public async Task ThenEventHasLabel(string wine) =>
        Assert.NotNull((await world.Db.FeedEvents.AsNoTracking().SingleAsync(e => e.WineName == wine)).LabelImageId);

    [Then(@"^die Aktivität ""([^""]*)"" zeigt Weingut ""([^""]*)"" und Jahrgang (\d+)$")]
    public async Task ThenEventSnapshot(string wine, string producer, int vintage)
    {
        var e = await world.Db.FeedEvents.AsNoTracking().SingleAsync(x => x.WineName == wine);
        Assert.Equal(producer, e.Producer);
        Assert.Equal(vintage, e.Vintage);
    }

    [Then(@"^keine Aktivität von ""([^""]*)"" enthält (.+)$")]
    public async Task ThenNoPrivateData(string userId, string quoted)
    {
        var events = await EventsOfAsync(userId);

        // By construction: the activity has no property for price, counterparty, notes, alcohol or grapes.
        var forbidden = new[] { "Price", "Counterparty", "Note", "Alcohol", "Grape", "Storage", "Slot", "Rack" };
        Assert.DoesNotContain(typeof(FeedEvent).GetProperties(), p => forbidden.Any(f => p.Name.Contains(f, StringComparison.OrdinalIgnoreCase)));

        var texts = events.SelectMany(e => new[] { e.WineName, e.Producer, e.OriginText }).Where(t => t is not null).ToList();
        foreach (var secret in Quoted(quoted))
            Assert.DoesNotContain(texts, t => t!.Contains(secret, StringComparison.OrdinalIgnoreCase));
    }

    // ----- Feed -----

    [When(@"^ich den Feed öffne$")]
    public async Task WhenFeed()
    {
        _pages.Clear();
        _pages.Add(await world.Feed.GetAsync());
    }

    [When(@"^ich den Feed öffne und dreimal ""Mehr laden"" wähle$")]
    public async Task WhenFeedPaged()
    {
        _pages.Clear();
        _pages.Add(await world.Feed.GetAsync());
        for (var i = 0; i < 2; i++)
        {
            var cursor = _pages[^1].NextCursor ?? throw new InvalidOperationException("Es gibt keine weitere Seite.");
            _pages.Add(await world.Feed.GetAsync(cursor.Before, cursor.BeforeId));
        }
        // "Mehr laden" a third time must not find anything: the last page has no cursor.
        Assert.Null(_pages[^1].NextCursor);
    }

    [Then(@"^erhalte ich Seiten mit (\d+), (\d+) und (\d+) Einträgen$")]
    public void ThenPages(int first, int second, int third) =>
        Assert.Equal(new[] { first, second, third }, _pages.Select(p => p.Items.Count).ToArray());

    [Then(@"^keine Aktivität wiederholt sich$")]
    public void ThenNoRepeats()
    {
        var ids = _pages.SelectMany(p => p.Items).Select(i => i.Id).ToList();
        Assert.Equal(ids.Count, ids.Distinct().Count());
    }

    [Then(@"^zeigt der Feed in dieser Reihenfolge:$")]
    public async Task ThenFeedOrder(Table table)
    {
        var items = (await CurrentFeedAsync()).ToList();
        Assert.Equal(table.RowCount, items.Count);
        for (var i = 0; i < table.RowCount; i++)
        {
            Assert.Equal(table.Rows[i]["Freund"], items[i].DisplayName);
            Assert.Equal(ParseKind(table.Rows[i]["Art"]), items[i].Kind);
            Assert.Equal(table.Rows[i]["Wein"], items[i].WineName);
        }
    }

    [Then(@"^zeigt (?:der|mein) Feed keine Aktivitäten$")]
    public async Task ThenFeedEmpty() => Assert.Empty(await CurrentFeedAsync());

    [Then(@"^zeigt der Feed keine Aktivitäten von (.+)$")]
    public async Task ThenFeedWithout(string quoted)
    {
        var items = await CurrentFeedAsync();
        foreach (var name in Quoted(quoted)) Assert.DoesNotContain(items, i => i.DisplayName == name);
    }

    [When(@"^ich das Bild einer Aktivität von ""([^""]*)"" abrufe$")]
    public async Task WhenEventImage(string ownerId)
    {
        var id = await world.Db.FeedEvents.Where(e => e.OwnerId == ownerId).Select(e => e.Id).FirstAsync();
        await world.TryAsync(async () => await world.Feed.GetEventImageAsync(ownerId, id));
    }

    private async Task<IReadOnlyList<FeedItemDto>> CurrentFeedAsync() =>
        _pages.Count > 0 ? _pages.SelectMany(p => p.Items).ToList() : (await world.Feed.GetAsync()).Items;

    private async Task<List<FeedEvent>> EventsOfAsync(string userId) =>
        await world.Db.FeedEvents.AsNoTracking().Where(e => e.OwnerId == userId).OrderBy(e => e.CreatedAt).ToListAsync();

    private static void AssertContainsRows(List<FeedEvent> events, Table table)
    {
        var remaining = events.ToList();
        foreach (var row in table.Rows)
        {
            var kind = ParseKind(row["Art"]);
            var quantity = row.TryGetValue("Flaschen", out var q) ? int.Parse(q) : 1;
            double? rating = row.TryGetValue("Bewertung", out var r) && r.Length > 0 ? CommonSteps.ParseStars(r) : null;
            var match = remaining.FirstOrDefault(e =>
                e.Kind == kind && e.WineName == row["Wein"] && e.Quantity == quantity && e.Rating == rating);
            Assert.True(match is not null, $"Keine Aktivität {row["Art"]} / {row["Wein"]} / {quantity} / {rating}. Vorhanden: " +
                string.Join("; ", events.Select(e => $"{e.Kind} {e.WineName} {e.Quantity} {e.Rating}")));
            remaining.Remove(match!);
        }
    }

    // ----- Friend view -----

    [When(@"^ich das Profil von ""([^""]*)"" öffne$")]
    public async Task WhenOpenProfile(string userId) => _view = await world.FriendCellars.GetUserAsync(userId);

    [Then(@"^sehe ich nur den Anzeigenamen ""([^""]*)"" und die Beziehung ""([^""]*)""$")]
    public void ThenOnlyName(string name, string status) => AssertOnlyName(name, status);

    private void AssertOnlyName(string name, string status)
    {
        Assert.Equal(name, _view!.DisplayName);
        Assert.Equal(ParseStatus(status), _view.Status);
        Assert.Null(_view.MemberSince);
        Assert.Null(_view.BottleCount);
        Assert.Null(_view.WineCount);
        Assert.Null(_view.CellarShared);
    }

    [Then(@"^sehe ich den Anzeigenamen ""([^""]*)"" und den Hinweis, dass der Keller nicht freigegeben ist$")]
    public void ThenCellarHidden(string name)
    {
        Assert.Equal(name, _view!.DisplayName);
        Assert.False(_view.CellarShared);
    }

    [Then(@"^sehe ich keine Flaschen- oder Weinzahl$")]
    public void ThenNoCounts()
    {
        Assert.Null(_view!.BottleCount);
        Assert.Null(_view.WineCount);
    }

    [Then(@"^sehe ich den Anzeigenamen ""([^""]*)"", ein Mitglied-seit-Datum, (\d+) Flaschen und (\d+) Weine$")]
    public void ThenFullProfile(string name, int bottles, int wines)
    {
        Assert.Equal(name, _view!.DisplayName);
        Assert.NotNull(_view.MemberSince);
        Assert.Equal(bottles, _view.BottleCount);
        Assert.Equal(wines, _view.WineCount);
        Assert.Equal(RelationStatus.Friends, _view.Status);
    }

    [Then(@"^sehe ich mein eigenes Profil als Ansicht, die Freunde sehen würden$")]
    public void ThenSelfView()
    {
        Assert.True(_view!.IsSelf);
        Assert.Equal("Anna Weiß", _view.DisplayName);
        Assert.NotNull(_view.MemberSince);
    }

    [Then(@"^das Abrufen von Keller, Weinen und Aktivitäten von ""([^""]*)"" wird mit ""([^""]*)"" abgelehnt$")]
    public async Task ThenForbiddenForStranger(string userId, string fragment)
    {
        await AssertNotFound(fragment, () => world.FriendCellars.GetCellarAsync(userId));
        await AssertNotFound(fragment, () => world.FriendCellars.ListWinesAsync(userId));
        await AssertNotFound(fragment, () => world.Feed.GetEventImageAsync(userId, Guid.NewGuid()));
    }

    [When(@"^ich den Keller von ""([^""]*)"" abrufe$")]
    public async Task WhenCellar(string userId) => _cellar = await world.FriendCellars.GetCellarAsync(userId);

    [Then(@"^sehe ich den Kellerraum mit den Regalen ""([^""]*)""$")]
    public void ThenRoom(string racks)
    {
        Assert.NotNull(_cellar!.Room);
        Assert.Equal(racks, string.Join(", ", _cellar.Room!.Racks.Where(r => r.Placement is not null).Select(r => r.Name)));
    }

    [Then(@"^ich kann das Regal ""([^""]*)"" von ""([^""]*)"" öffnen und sehe in Reihe (\d+), Spalte (\d+) den Wein ""([^""]*)""$")]
    public async Task ThenOpenRack(string rack, string userId, int row, int column, string wine)
    {
        var id = _cellar!.Racks.Single(r => r.Name == rack).Id;
        var dto = await world.FriendCellars.GetRackAsync(userId, id);
        Assert.Equal(wine, dto.Slots.Single(s => s.Row == row && s.Column == column).Wine.Name);
    }

    [Then(@"^sehe ich keinen Kellerraum, aber das Regal ""([^""]*)"" mit (\d+) Fächern und (\d+) belegtem Fach$")]
    public void ThenRacksOnly(string rack, int capacity, int occupied)
    {
        Assert.Null(_cellar!.Room);
        var r = Assert.Single(_cellar.Racks, x => x.Name == rack);
        Assert.Equal(capacity, r.Capacity);
        Assert.Equal(occupied, r.Occupied);
    }

    [Then(@"^sehe ich weder Kellerraum noch Regale$")]
    public void ThenNoRoomNoRacks()
    {
        Assert.Null(_cellar!.Room);
        Assert.Empty(_cellar.Racks);
    }

    [Then(@"^die Weine von ""([^""]*)"" lauten ""([^""]*)""$")]
    public async Task ThenWines(string userId, string names) =>
        Assert.Equal(names, string.Join(", ", (await world.FriendCellars.ListWinesAsync(userId)).Select(w => w.Name)));

    [When(@"^ich den Wein ""([^""]*)"" von ""([^""]*)"" öffne$")]
    public async Task WhenOpenWine(string name, string userId) =>
        _wine = await world.FriendCellars.GetWineAsync(userId, await WineIdAsync(userId, name));

    [Then(@"^sehe ich Stammdaten und (\d+) Flaschen$")]
    public void ThenWineDetail(int quantity)
    {
        Assert.Equal("Sassicaia", _wine!.Name);
        Assert.Equal(quantity, _wine.Quantity);
    }

    [Then(@"^das Wein-Detail enthält weder Preis noch Notizen$")]
    public void ThenNoPrivate()
    {
        Assert.DoesNotContain(typeof(FriendWineDto).GetProperties(),
            p => p.Name.Contains("Price", StringComparison.OrdinalIgnoreCase) || p.Name.Contains("Note", StringComparison.OrdinalIgnoreCase));
        var json = JsonSerializer.Serialize(_wine);
        Assert.DoesNotContain("99.5", json, StringComparison.Ordinal);
        Assert.DoesNotContain("Geheimtipp", json, StringComparison.Ordinal);
    }

    [Then(@"^das Öffnen des Weins ""([^""]*)"" von ""([^""]*)"" wird mit ""([^""]*)"" abgelehnt$")]
    public async Task ThenWineForbidden(string name, string userId, string fragment)
    {
        var id = await WineIdAsync(userId, name);
        await AssertNotFound(fragment, () => world.FriendCellars.GetWineAsync(userId, id));
    }

    [Then(@"^wird das Abrufen von Keller, Weinen und Regalen von ""([^""]*)"" mit ""([^""]*)"" abgelehnt$")]
    public async Task ThenCellarForbidden(string userId, string fragment)
    {
        await AssertNotFound(fragment, () => world.FriendCellars.GetCellarAsync(userId));
        await AssertNotFound(fragment, () => world.FriendCellars.ListWinesAsync(userId));
        await AssertNotFound(fragment, () => world.FriendCellars.GetRackAsync(userId, Guid.NewGuid()));
    }

    [Then(@"^wird jeder Zugriff von ""([^""]*)"" auf Annas Keller, Regal, Weine, Wein ""([^""]*)"" und Bilder mit ""([^""]*)"" abgelehnt$")]
    public async Task ThenEverythingForbidden(string viewer, string wineName, string fragment)
    {
        Assert.Equal(viewer, world.User.UserId);
        var wineId = await WineIdAsync("anna", wineName);
        var rackId = await world.Db.Racks.Where(r => r.OwnerId == "anna").Select(r => (Guid?)r.Id).FirstOrDefaultAsync() ?? Guid.NewGuid();
        await AssertNotFound(fragment, () => world.FriendCellars.GetCellarAsync("anna"));
        await AssertNotFound(fragment, () => world.FriendCellars.GetRackAsync("anna", rackId));
        await AssertNotFound(fragment, () => world.FriendCellars.ListWinesAsync("anna"));
        await AssertNotFound(fragment, () => world.FriendCellars.GetWineAsync("anna", wineId));
        foreach (var kind in Enum.GetValues<FriendImageKind>())
            await AssertNotFound(fragment, () => world.FriendCellars.GetWineImageAsync("anna", wineId, kind));
        var eventId = await world.Db.FeedEvents.Where(e => e.OwnerId == "anna").Select(e => (Guid?)e.Id).FirstOrDefaultAsync() ?? Guid.NewGuid();
        await AssertNotFound(fragment, () => world.Feed.GetEventImageAsync("anna", eventId));
    }

    [Then(@"^kann ""([^""]*)"" das Etikett von Annas Wein ""([^""]*)"" abrufen$")]
    public async Task ThenLabelAvailable(string viewer, string wineName)
    {
        var image = await world.FriendCellars.GetWineImageAsync("anna", await WineIdAsync("anna", wineName), FriendImageKind.Label);
        Assert.NotEmpty(image.Data);
        var back = await world.FriendCellars.GetWineImageAsync("anna", await WineIdAsync("anna", wineName), FriendImageKind.Back);
        Assert.NotEmpty(back.Data);
    }

    [Then(@"^der bestehende Bildabruf von ""([^""]*)"" liefert Annas Originalfoto nicht$")]
    public async Task ThenOwnImageRouteStaysPrivate(string viewer)
    {
        var labelId = await world.Db.Wines.Where(w => w.OwnerId == "anna" && w.Catalog.LabelSourceImageId != null).Select(w => w.Catalog.LabelSourceImageId!.Value).FirstAsync();
        await AssertNotFound("nicht gefunden", () => world.Images.GetAsync(labelId));
    }

    [Then(@"^liefert der Weg über ""([^""]*)"" für Annas Wein ""([^""]*)"" ""([^""]*)""$")]
    public async Task ThenWrongOwner(string otherOwner, string wineName, string fragment)
    {
        var wineId = await WineIdAsync("anna", wineName);
        await AssertNotFound(fragment, () => world.FriendCellars.GetWineAsync(otherOwner, wineId));
        await AssertNotFound(fragment, () => world.FriendCellars.GetWineImageAsync(otherOwner, wineId, FriendImageKind.Label));
    }

    [Then(@"^bieten die Freundes-Dienste keine schreibenden Methoden an$")]
    public void ThenReadOnly()
    {
        var writing = new[] { "Add", "Update", "Delete", "Remove", "Set", "Create", "Save", "Place", "Consume", "Move", "Post", "Put" };
        foreach (var type in new[] { typeof(FriendCellarService), typeof(FeedService), typeof(IFriendAccess) })
        {
            var methods = type.GetMethods(BindingFlags.Public | BindingFlags.Instance | BindingFlags.DeclaredOnly).Select(m => m.Name);
            Assert.DoesNotContain(methods, m => writing.Any(w => m.StartsWith(w, StringComparison.Ordinal)));
        }
    }

    private static async Task AssertNotFound(string fragment, Func<Task> action)
    {
        var ex = await Assert.ThrowsAsync<NotFoundException>(action);
        Assert.Contains(fragment, ex.Message, StringComparison.OrdinalIgnoreCase);
    }
}
