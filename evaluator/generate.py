"""Generate committed, language-independent state traces using integer arithmetic."""
from pathlib import Path
from random import Random
import sys

MAX = 2**63 - 1


def trace(seed):
    rng = Random(seed)
    ids = ("A", "a", "01")
    balances = dict.fromkeys(ids, 0)
    events = []
    lines = [f"[seed{seed}]", *(f"create {x} OK" for x in ids)]
    ops = [("deposit", "A", "a", MAX), ("deposit", "a", "A", 1),
           ("transfer", "A", "a", MAX), ("transfer", "a", "A", 2),
           ("withdraw", "a", "A", 1), ("transfer", "A", "a", MAX),
           ("transfer", "a", "01", MAX), ("withdraw", "01", "A", MAX)]
    for i in range(40):
        op, a, b, n = ops[i] if i < len(ops) else (
            rng.choice(["transfer", "withdraw", "deposit"]), rng.choice(ids),
            rng.choice(ids), rng.choice([0, -2**63, MAX, MAX-1, 1, 7, 21]))
        debit = a if op != "deposit" else None
        credit = b if op == "transfer" else a if op == "deposit" else None
        if n <= 0:
            status = "INVALID_AMOUNT"
        elif debit == credit:
            status = "SAME_ACCOUNT"
        elif debit and balances[debit] < n:
            status = "OVERDRAFT"
        elif credit and balances[credit] + n > MAX:
            status = "OVERFLOW"
        else:
            status = "OK"
            events.append((debit, credit, n))
            if debit:
                balances[debit] -= n
            if credit:
                balances[credit] += n
        target = " " + b if op == "transfer" else ""
        lines.append(f"{op} {a}{target} {n} {status}")
        # Independently reconstruct each account from the chronological event log.
        for x in ids:
            changes = [v if dst == x else -v for src,dst,v in events if x in (src,dst)]
            assert sum(changes) == balances[x] and 0 <= balances[x] <= MAX
            lines.extend([f"balance {x} {balances[x]}", f"history {x} {str(changes).replace(' ', '')}"])
        assert sum(balances.values()) == sum(v for s,d,v in events if not s) - sum(v for s,d,v in events if not d)
    return lines


target = Path(__file__).with_name("v1.cases")
base = target.read_text().split("[precedence]")[0]
data = base + """[precedence]
create A OK
create B OK
deposit B 9223372036854775807 OK
transfer A B 1 OVERDRAFT
transfer A X 1 UNKNOWN
transfer X X 1 UNKNOWN
deposit X -1 INVALID_AMOUNT
withdraw X 0 INVALID_AMOUNT
transfer A A -9223372036854775808 INVALID_AMOUNT
withdraw A -9223372036854775808 INVALID_AMOUNT
balance X UNKNOWN
history X UNKNOWN
""" + "".join("\n".join(trace(seed)) + "\n" for seed in (17, 83, 241))
if "--check" in sys.argv:
    if data != target.read_text():
        sys.exit("Fixture drift")
else:
    target.write_text(data)
