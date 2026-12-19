from pathlib import Path

import pytest
from solution import Solution
from wallet import Rejected


@pytest.mark.parametrize("case", sorted(Path("cases").glob("*.txt")), ids=lambda p: p.stem)
def test_case(case):
    w = Solution()
    for line in case.read_text().splitlines():
        op, *args, expected = line.split()
        if op in ("deposit", "withdraw", "transfer"):
            args[-1] = int(args[-1])
        try:
            value = getattr(w, op)(*args)
            actual = "OK" if value is None else str(value).replace(" ", "")
        except Rejected as error:
            actual = str(error)
        assert actual == expected, line
