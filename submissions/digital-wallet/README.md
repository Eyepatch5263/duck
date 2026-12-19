# Digital Wallet submissions

`v1/reference/` contains the known-good reference implementation for each
currently supported language. These are copies of the deterministic engine's
reference implementations in `evaluator/`; keep both in sync when the contract
or reference implementation changes.

| Language | Submission file |
| --- | --- |
| Java | `v1/reference/java/Solution.java` |
| C++17 | `v1/reference/cpp/solution.hpp` |
| C# | `v1/reference/csharp/Solution.cs` |
| Python | `v1/reference/python/solution.py` |
| Go | `v1/reference/go/solution.go` |

These files are reference fixtures, not individual user submissions. The
current web app does not yet publish editor code into this repository, and the
existing local judge does not yet accept arbitrary submitted source files.
