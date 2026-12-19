public sealed class Solution : IWallet
{
    private readonly Dictionary<string, List<long>> entries = new();

    public void Create(string id)
    {
        if (!entries.TryAdd(id, new())) throw new Rejected("DUPLICATE");
    }

    public long[] History(string id) =>
        entries.TryGetValue(id, out var changes) ? changes.ToArray() : throw new Rejected("UNKNOWN");

    public long Balance(string id) => History(id).Sum();
    public void Deposit(string id, long amount) => Move("", id, amount);
    public void Withdraw(string id, long amount) => Move(id, "", amount);
    public void Transfer(string from, string to, long amount) => Move(from, to, amount);

    private void Move(string from, string to, long amount)
    {
        if (amount <= 0) throw new Rejected("INVALID_AMOUNT");
        long debit = from == "" ? 0 : Balance(from);
        long credit = to == "" ? 0 : Balance(to);
        if (from == to) throw new Rejected("SAME_ACCOUNT");
        if (from != "" && debit < amount) throw new Rejected("OVERDRAFT");
        if (credit > long.MaxValue - amount) throw new Rejected("OVERFLOW");
        if (from != "") entries[from].Add(-amount);
        if (to != "") entries[to].Add(amount);
    }
}
