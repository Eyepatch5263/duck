# Digital Wallet v1 · suite 1.1.0

The public contract is authoritative. These clause IDs refer to the matching
sections of public/wallet/v1/README.md. All comparisons use public methods.
There are no complexity, class structure, concurrency or elapsed-time scores.

| Scenario | Contract clauses | What to look for |
| --- | --- | --- |
| creation | W1 W2 W4 W6 | empty state, duplicates preserve funds |
| withdrawal | W2 W3 W4 | repeated credit, exact drain, signed history |
| transfer | W3 W4 | both sides in order and conservation |
| unknown | W1 W5 W6 | missing endpoints, rejection never creates X |
| invalid | W1 W5 W6 | zero, negative and minimum signed integer |
| self | W5 W6 | same account precedes overdraft |
| overdraft | W3 W5 W6 | insufficient funds on debit or transfer |
| depositOverflow | W1 W3 W4 W5 W6 | maximum, plus one, full withdrawal |
| transferOverflow | W3 W4 W5 W6 | reject both legs then reach exact maximum |
| precedence | W1 W5 W6 | competing errors including overdraft vs overflow |
| seed17, seed83, seed241 | W1–W6 | independent IDs A, a, 01 and long chains |

Each seeded scenario contains 40 mutations after setup. After each mutation,
the generator checks conservation, bounds and agreement between running
balances and the event log. Every account is queried after every step.
This is a bounded sample, not exhaustive coverage or a formal proof. The
independently structured Python alternate also validates the fixture outputs.
The alternate stores balances separately. The reference sums the ledger.
All four rollback failures arise from the same defect.

Run `python3 evaluator/generate.py --check` to reproduce the generated suffix.
The prefix up to precedence is hand-authored. Run without --check to regenerate.
Use Python 3.12 for seed reproduction. Store 64-bit literals as decimal text.
Bump suiteVersion for a behavioral suite change. Review the changed expectations
and regenerate web/lib/records.json only from actual CLI outputs. Run verify.py
to compare every field including scenario IDs against those records.

The local runner compiles each solution once per invocation. Setup, compilation
and framework commands have individual 240-second operational watchdogs.
TIMEOUT and RESOURCE_LIMIT are inconclusive operational outcomes. The latter
requires explicit SIGXCPU or SIGXFSZ evidence. Unknown termination or missing
reports are judge errors. No memory limit is inferred from a generic kill.
The prototype does not provide isolation or enforce per-candidate resource quotas.
There is no result cache or automatic penalty for a machine outage.
