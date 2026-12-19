public sealed class Solution : IWallet
{
    public void Create(string id) => throw new NotImplementedException();
    public void Deposit(string id, long amount) => throw new NotImplementedException();
    public void Withdraw(string id, long amount) => throw new NotImplementedException();
    public void Transfer(string from, string to, long amount) => throw new NotImplementedException();
    public long Balance(string id) => throw new NotImplementedException();
    public long[] History(string id) => throw new NotImplementedException();
}
