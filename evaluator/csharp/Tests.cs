using Xunit;
using System.Globalization;

public class Tests
{
    public static IEnumerable<object[]> Cases() =>
        Directory.GetFiles("cases", "*.txt").OrderBy(x => x).Select(x => new object[] { x });

    [Theory]
    [MemberData(nameof(Cases))]
    public void Replay(string file)
    {
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;
        IWallet wallet = new Solution();
        foreach (var line in File.ReadLines(file))
        {
            var f = line.Split(' ');
            var id = f[1];
            long n = f.Length > 3 ? long.Parse(f[^2]) : 0;
            string actual = "OK";
            try
            {
                switch (f[0])
                {
                    case "create": wallet.Create(id); break;
                    case "deposit": wallet.Deposit(id, n); break;
                    case "withdraw": wallet.Withdraw(id, n); break;
                    case "transfer": wallet.Transfer(id, f[2], n); break;
                    case "balance": actual = wallet.Balance(id).ToString(); break;
                    case "history": actual = "[" + string.Join(",", wallet.History(id)) + "]"; break;
                    default: throw new InvalidDataException(line);
                }
            }
            catch (Rejected e) { actual = e.Message; }
            Assert.True(actual == f[^1], $"{line} got {actual}");
        }
    }
}
