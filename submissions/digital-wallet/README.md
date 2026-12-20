# Digital Wallet submissions

`v1/reference/` contains the known-good reference implementation for each
currently supported language. These are copies of the deterministic engine's
reference implementations in `evaluator/`; keep both in sync when the contract
or reference implementation changes.

| Language | Reference file | User submission file |
| --- | --- | --- |
| Java | `v1/reference/java/Solution.java` | `v1/users/<github-login>/java/Solution.java` |
| C++17 | `v1/reference/cpp/solution.hpp` | `v1/users/<github-login>/cpp/solution.hpp` |
| JavaScript | `v1/reference/javascript/Solution.js` | `v1/users/<github-login>/javascript/Solution.js` |
| Python | `v1/reference/python/solution.py` | `v1/users/<github-login>/python/solution.py` |
| Go | `v1/reference/go/solution.go` | `v1/users/<github-login>/go/solution.go` |

Pushing a user file under `v1/users/` to `main` starts the
`Digital Wallet submissions` workflow. It selects the changed language file,
substitutes that source into a fresh copy of the existing v1 judge, and reports
the deterministic verdict as the GitHub Actions check on the commit. Pull
requests targeting `main` are also checked. The user folder must be a valid
GitHub login, and the file name must match the language table.

The web app does not yet publish editor drafts into this central folder. That
requires the GitHub App to have Contents: read and write on this repository and
an app-side publish endpoint. The workflow itself requires only read access to
repository contents. Returning its result into Duck's History is a separate
integration; GitHub Actions checks are available immediately in the repository.

This is an initial CI runner, not a hardened hostile-code sandbox. Jobs use
GitHub-hosted ephemeral runners, read-only contents permissions, no repository
secrets, and a stripped child-process environment. Submitted programs can still
run arbitrary code and have network access on the runner; do not treat this as
safe for hostile submissions until execution is moved into a separately audited
no-network sandbox with strict resource limits and independent result
verification.
