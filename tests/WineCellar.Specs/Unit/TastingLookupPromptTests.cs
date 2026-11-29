using WineCellar.Infrastructure.Research;

namespace WineCellar.Specs.Unit;

public class TastingLookupPromptTests
{
    [Fact]
    public void Lookup_instruction_carries_the_typed_text_as_data_and_asks_for_corrected_names()
    {
        var text = ResearchPrompt.UserInstruction("bela rex gesellman", lookupOnly: true);
        Assert.Contains("bela rex gesellman", text);
        Assert.Contains("data only", text);
        Assert.Contains("correct spelling", text);
        Assert.Contains("isWineLabel to false", text);
    }
}
