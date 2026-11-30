using WineCellar.Application.Services;
using WineCellar.Domain;

namespace WineCellar.Specs.Unit;

public class DisplayNameTests
{
    [Theory]
    [InlineData("Anna")]
    [InlineData("  Anna Weiß  ")]
    [InlineData("a.b_c-d 1")]
    [InlineData("abcdefghijklmnopqrstuvwxyz0123")] // 30
    public void Valid(string name) => Assert.NotEmpty(UserProfile.CleanName(name));

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("ab")]
    [InlineData("   ab   ")]
    [InlineData("abcdefghijklmnopqrstuvwxyz01234")] // 31
    [InlineData("Max@Mustermann")]
    [InlineData("<b>fett</b>")]
    [InlineData("Wein/Freund")]
    public void Invalid(string? name) => Assert.Throws<DomainException>(() => UserProfile.CleanName(name));

    [Fact]
    public void TrimsAndIgnoresCase()
    {
        var a = new UserProfile();
        a.SetDisplayName("  Weinfreund Max ");
        Assert.Equal("Weinfreund Max", a.DisplayName);
        Assert.Equal(UserProfile.Normalize("weinfreund max"), a.NormalizedDisplayName);
    }

    [Theory]
    [InlineData("anna@example.com", "anna")]
    [InlineData("max.muster+test@example.com", "max.mustertest")]
    [InlineData("a@example.com", "Weinfreund")]
    [InlineData(null, "Weinfreund")]
    [InlineData("", "Weinfreund")]
    public void DefaultNameFromAddressDoesNotRevealTheDomain(string? seed, string expected)
    {
        var name = ProfileService.DefaultNameFrom(seed);
        Assert.Equal(expected, name);
        Assert.DoesNotContain("example", name);
    }

    [Fact]
    public void DefaultNameLeavesRoomForANumber()
    {
        var name = ProfileService.DefaultNameFrom(new string('x', 80) + "@example.com");
        Assert.True(name.Length <= UserProfile.MaxNameLength - 5);
    }
}

public class FriendshipTests
{
    [Fact]
    public void PairKeyIsTheSameInBothDirections() =>
        Assert.Equal(Friendship.PairKeyOf("anna", "ben"), Friendship.PairKeyOf("ben", "anna"));

    [Fact]
    public void PairKeyDiffersForDifferentPairs() =>
        Assert.NotEqual(Friendship.PairKeyOf("anna", "ben"), Friendship.PairKeyOf("anna", "carla"));

    [Fact]
    public void RequestToSelfIsRefused() =>
        Assert.Throws<DomainException>(() => Friendship.Request("anna", "anna", DateTime.UtcNow));

    [Fact]
    public void AcceptConfirms()
    {
        var f = Friendship.Request("anna", "ben", DateTime.UtcNow);
        Assert.Equal(FriendshipStatus.Pending, f.Status);
        f.Accept(DateTime.UtcNow);
        Assert.Equal(FriendshipStatus.Accepted, f.Status);
        Assert.NotNull(f.AcceptedAt);
        Assert.Equal("ben", f.OtherUser("anna"));
        Assert.Equal("anna", f.OtherUser("ben"));
    }
}
