#!/usr/bin/env python3
"""Build a GitHub Actions matrix from changed Wallet v1 submission files."""
import json
import os
from pathlib import Path
import subprocess
import sys

from submission_paths import parse_submission_path


def changed_files(candidate: Path, base: str, head: str) -> list[str]:
    if not head or any(c not in "0123456789abcdef" for c in head.lower()):
        raise ValueError("Invalid head revision")
    if not base or set(base) == {"0"}:
        args = ["git", "ls-tree", "-r", "--name-only", "-z", head]
    else:
        if any(c not in "0123456789abcdef" for c in base.lower()):
            raise ValueError("Invalid base revision")
        args = ["git", "diff", "--name-only", "-z", base, head, "--"]
    result = subprocess.run(args, cwd=candidate, check=True, capture_output=True)
    return [name.decode("utf-8", "strict") for name in result.stdout.split(b"\0") if name]


def main() -> int:
    if len(sys.argv) != 4:
        print(
            "usage: python3 scripts/submission_matrix.py <base-sha> <head-sha> <candidate-root>",
            file=sys.stderr,
        )
        return 2
    base, head, candidate_arg = sys.argv[1:]
    candidate = Path(candidate_arg).resolve(strict=True)
    entries = []
    seen = set()
    for relative in changed_files(candidate, base, head):
        parsed = parse_submission_path(relative)
        if not parsed or relative in seen:
            continue
        seen.add(relative)
        path = candidate / relative
        if path.is_symlink() or not path.is_file():
            continue
        entries.append({"language": parsed[0], "path": relative})

    matrix = {"include": entries}
    output = os.environ.get("GITHUB_OUTPUT")
    line = f"matrix={json.dumps(matrix, separators=(',', ':'))}\n"
    has_entries = f"has_entries={'true' if entries else 'false'}\n"
    if output:
        with open(output, "a", encoding="utf-8") as stream:
            stream.write(line)
            stream.write(has_entries)
    else:
        print(line, end="")
        print(has_entries, end="")
    return 0


if __name__ == "__main__":
    sys.exit(main())
