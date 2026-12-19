public sealed class Rejected(string code) : Exception(code) { }

public interface IWallet
{
    void Create(string id);
    void Deposit(string id, long amount);
    void Withdraw(string id, long amount);
    void Transfer(string from, string to, long amount);
    long Balance(string id);
    long[] History(string id);
}
