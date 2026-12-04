using Microsoft.EntityFrameworkCore;
using Reqnroll;
using WineCellar.Application;
using WineCellar.Application.Capture;
using WineCellar.Domain;
using WineCellar.Specs.Support;

namespace WineCellar.Specs.Steps;

[Binding]
public class BestLabelSteps(TestWorld world)
{
    private Guid _oldLabel, _oldBack;
    private WineDto? _result;

    [Given(@"die Etikettenbewertung ist aktiv")]
    public void GivenRatingActive() => world.EnableLabelRating();

    [Given(@"die Etikettenbewertung ist nicht erreichbar")]
    public void GivenRatingDown() => world.LabelRater.Unavailable = true;

    [Given(@"das nächste Etikett wird mit (\d+) bewertet")]
    public void GivenNextScore(int score) => world.LabelRater.DefaultScore = score;

    [Given(@"""([^""]*)"" hat ein Katalogetikett mit der Note (\d+)")]
    public async Task GivenCatalogLabel(string name, int score)
    {
        var catalog = await world.Db.CatalogWines.SingleAsync(c => c.Name == name);
        var image = new StoredImage { OwnerId = world.User.UserId, ContentType = "image/png", Data = [1, 2, 3] };
        world.Db.StoredImages.Add(image);
        catalog.LabelImageId = image.Id;
        catalog.LabelScore = score;
        await world.Db.SaveChangesAsync();
        _oldLabel = image.Id;
    }

    [Given(@"""([^""]*)"" hat eine Katalog-Rückseite mit der Note (\d+)")]
    public async Task GivenCatalogBack(string name, int score)
    {
        var catalog = await world.Db.CatalogWines.SingleAsync(c => c.Name == name);
        var image = new StoredImage { OwnerId = world.User.UserId, ContentType = "image/png", Data = [4, 5, 6] };
        world.Db.StoredImages.Add(image);
        catalog.BackImageId = image.Id;
        catalog.BackScore = score;
        await world.Db.SaveChangesAsync();
        _oldBack = image.Id;
    }

    [When(@"ich ein neues Etikett für ""([^""]*)"" einreiche")]
    public async Task WhenSubmitLabel(string name)
    {
        var (photo, corners) = TestImages.Photo(1200, 900,
            new LabelCorners(new(0.3, 0.15), new(0.7, 0.15), new(0.7, 0.85), new(0.3, 0.85)), png: true);
        _result = await world.LabelImages.SetAsync((await world.FindWineAsync(name)).Id, photo, Dto(corners));
    }

    [When(@"ich eine neue Rückseite für ""([^""]*)"" einreiche")]
    public async Task WhenSubmitBack(string name)
    {
        var (photo, corners) = TestImages.Photo(1200, 900,
            new LabelCorners(new(0.3, 0.15), new(0.7, 0.15), new(0.7, 0.85), new(0.3, 0.85)), png: true);
        _result = await world.BackImages.SetAsync((await world.FindWineAsync(name)).Id, photo, Dto(corners));
    }

    [Then(@"zeigt der Katalogwein ""([^""]*)"" das neue Etikett mit der Note (\d+)")]
    public async Task ThenNewLabel(string name, int score)
    {
        var catalog = await world.Db.CatalogWines.AsNoTracking().SingleAsync(c => c.Name == name);
        Assert.NotEqual(_oldLabel, catalog.LabelImageId);
        Assert.NotNull(catalog.LabelImageId);
        Assert.Equal(score, catalog.LabelScore);
    }

    [Then(@"zeigt der Katalogwein ""([^""]*)"" weiterhin das alte Etikett")]
    public async Task ThenOldLabel(string name) =>
        Assert.Equal(_oldLabel, (await world.Db.CatalogWines.AsNoTracking().SingleAsync(c => c.Name == name)).LabelImageId);

    [Then(@"zeigt der Katalogwein ""([^""]*)"" weiterhin die alte Rückseite")]
    public async Task ThenOldBack(string name) =>
        Assert.Equal(_oldBack, (await world.Db.CatalogWines.AsNoTracking().SingleAsync(c => c.Name == name)).BackImageId);

    [Then(@"meldet die Einreichung ""([^""]*)""")]
    public void ThenMessage(string fragment) =>
        Assert.Contains(fragment, _result!.Submission!.Message, StringComparison.OrdinalIgnoreCase);

    [Then(@"das alte Katalogetikett ist gelöscht")]
    public async Task ThenOldDeleted() => Assert.False(await world.Db.StoredImages.AnyAsync(i => i.Id == _oldLabel));

    private static IReadOnlyList<LabelPointDto> Dto(LabelCorners c) => c.Points.Select(p => new LabelPointDto(p.X, p.Y)).ToList();
}
