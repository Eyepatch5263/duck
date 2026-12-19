# Digital Wallet · v1

Choose one language directory. Implement the interface in its solution file.
Keep the supplied names and signatures. You choose the internal design.
Public examples are expected to fail until you implement the methods.

| Directory | Entry point and rejection convention | Run the public test inside that directory |
| --- | --- | --- |
| java | public no-argument Solution implements Wallet. Throw Wallet.Rejected with Wallet.Error | `javac *.java && java Example` |
| cpp | default-constructible Solution implements Wallet. Throw Rejected with the exact code | `cmake -S . -B build && cmake --build build && ctest --test-dir build` |
| csharp | public parameterless Solution implements IWallet. Throw Rejected with the exact code | `dotnet test` |
| python | Solution() implements Wallet. Raise Rejected with the exact code. Enforce signed 64-bit bounds despite unbounded int | `python3 -m pytest -q` |
| go | New() returns *Solution implementing Wallet. Return nil on success or an error whose Error() equals the code. Ignore query values on failure | `go test` |

Use Java 21, C++17 with CMake 3.20+ and GoogleTest, .NET 8 with the supplied
xUnit project, Python 3.10+ with pytest 8.3.5, or Go 1.22+. No evaluator
files are needed.

Each instance starts empty. [W1] Calls are sequential. IDs are case-sensitive,
nonempty ASCII alphanumeric strings. Inputs are non-null. Money is expressed
in integer minor units using signed 64-bit values. Balances range from zero
through 9223372036854775807 inclusive.

- [W2] create(id) opens an account at zero with empty history. Reject DUPLICATE for an existing ID.
- deposit(id, amount) adds funds. withdraw(id, amount) removes funds.
- transfer(from, to, amount) moves funds in a single atomic operation.
- [W4] balance(id) returns the current amount.
- history(id) returns the ordered signed changes, oldest first. Credits are
  positive and debits negative. Each successful movement adds one entry per
  affected account. Queries and creation add none. Callers only read results.

[W5] Report the first applicable error code in this order
for operations other than creation.

1. INVALID_AMOUNT for any supplied amount at or below zero.
2. UNKNOWN for any absent account, including on queries.
3. SAME_ACCOUNT for a transfer to oneself.
4. OVERDRAFT for insufficient available funds.
5. OVERFLOW if the resulting credit would exceed the maximum.

[W6] Every rejection preserves all accounts, balances and histories. For example,
create A and B, deposit 100 into A and transfer 40 from A to B. A now has 60
and [100,-40]. B has 40 and [40]. Withdrawing 61 from A throws OVERDRAFT
and both accounts stay exactly as shown.

The W1–W6 labels identify existing v1 rules. W1 includes exact string
identity (A, a and 01 are separate IDs). Inputs outside the stated domain
are unspecified. W3 includes both sides of a transfer. Use the mathematical
sum to determine overflow before changing either side. W4 includes history
ordering. W5 is checked in the listed order even when several conditions hold.
W6 also prohibits accidentally creating an account on a rejected call.
