"""Path contract for the central Digital Wallet submission workflow."""
from pathlib import PurePosixPath
import re

LANGUAGES = {
    "java": ("Solution.java", "evaluator/reference/Solution.java"),
    "cpp": ("solution.hpp", "evaluator/cpp/reference.hpp"),
    "javascript": ("Solution.js", "evaluator/javascript/reference.js"),
    "python": ("solution.py", "evaluator/python/reference.py"),
    "go": ("solution.go", "evaluator/go/reference.go"),
}
_LOGIN = re.compile(r"[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?\Z")


def parse_submission_path(value: str) -> tuple[str, str] | None:
    """Accept only submissions/digital-wallet/v1/users/<login>/<lang>/<file>."""
    if not isinstance(value, str) or "\\" in value:
        return None
    path = PurePosixPath(value)
    parts = path.parts
    if len(parts) != 7 or path.is_absolute() or any(p in (".", "..") for p in parts):
        return None
    if parts[:4] != ("submissions", "digital-wallet", "v1", "users"):
        return None
    login, language, filename = parts[4:]
    if not _LOGIN.fullmatch(login) or language not in LANGUAGES:
        return None
    if filename != LANGUAGES[language][0]:
        return None
    return language, path.as_posix()
