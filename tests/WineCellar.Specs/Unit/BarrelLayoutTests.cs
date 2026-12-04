using WineCellar.Domain;

namespace WineCellar.Specs.Unit;

public class BarrelLayoutTests
{
    [Fact]
    public void SmallBarrelHoldsTwelveAboveAndTwelveBelow()
    {
        Assert.Equal([3, 4, 5, 5, 4, 3], BarrelLayout.RowWidths(BarrelSize.Small));
        Assert.Equal(24, BarrelLayout.Capacity(BarrelSize.Small));
        Assert.Equal(44, BarrelLayout.Capacity(BarrelSize.Large));
    }

    [Theory]
    [InlineData(1, true, 3)]
    [InlineData(3, true, 1)]
    [InlineData(4, false, 3)]
    [InlineData(6, false, 1)]
    public void RowsMapToCompartmentAndLayer(int row, bool upper, int layer)
    {
        Assert.Equal(upper, BarrelLayout.IsUpper(BarrelSize.Small, row));
        Assert.Equal(layer, BarrelLayout.Layer(BarrelSize.Small, row));
    }

    [Theory]
    [InlineData(BarrelSize.Small)]
    [InlineData(BarrelSize.Large)]
    public void BottlesDoNotOverlapAndStayInside(BarrelSize size)
    {
        var widths = BarrelLayout.RowWidths(size);
        var centers = new List<(double X, double Y)>();
        for (var row = 1; row <= widths.Count; row++)
        for (var column = 1; column <= widths[row - 1]; column++)
            centers.Add(BarrelLayout.Center(size, row, column));

        var inner = BarrelLayout.InnerDiameterCm(size) / 2;
        foreach (var (x, y) in centers)
        {
            Assert.True(Math.Sqrt(x * x + y * y) + BarrelLayout.BottleCm / 2 <= inner);
            Assert.True(Math.Abs(y) >= BarrelLayout.ShelfCm / 2 + BarrelLayout.BottleCm / 2 - 1e-9);
        }
        for (var i = 0; i < centers.Count; i++)
        for (var j = i + 1; j < centers.Count; j++)
        {
            var d = Math.Sqrt(Math.Pow(centers[i].X - centers[j].X, 2) + Math.Pow(centers[i].Y - centers[j].Y, 2));
            Assert.True(d >= BarrelLayout.BottleCm - 1e-9, $"Flaschen {i} und {j} überlappen ({d:0.00} cm)");
        }
    }

    [Fact]
    public void OuterDiameters()
    {
        Assert.Equal(57, BarrelLayout.OuterDiameterCm(BarrelSize.Small));
        Assert.Equal(73, BarrelLayout.OuterDiameterCm(BarrelSize.Large));
    }

    [Fact]
    public void RackUsesLayout()
    {
        var rack = new Rack();
        rack.Set("Fass", 0, 0, RackType.Barrel, BarrelSize.Small);
        Assert.Equal(6, rack.Height);
        Assert.Equal(5, rack.Width);
        Assert.True(rack.Contains(3, 5));
        Assert.False(rack.Contains(1, 4));
        Assert.Equal("unten, Lage 1, Position 2", rack.DescribeSlot(6, 2));
    }
}
