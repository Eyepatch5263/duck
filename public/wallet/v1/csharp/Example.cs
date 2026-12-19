using Xunit;

public class Example
{
    [Fact]
    public void Movement()
    {
        IWallet wallet = new Solution();
        wallet.Create("A");
        wallet.Deposit("A", 10);
        wallet.Withdraw("A", 3);
        Assert.Equal(7L, wallet.Balance("A"));
        Assert.Equal(new long[] {10, -3}, wallet.History("A"));
    }
}
