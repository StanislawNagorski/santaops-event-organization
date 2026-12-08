#!/usr/bin/env python3.14
"""Tokens of the new T1 text, o200k_base. Offline: pass a local rank file (`<base64> <rank>` lines) as the first argument.

Own byte-pair merge with the o200k_base rank file; the split pattern is the ASCII reading of the published one, so the texts must be ASCII.
"""
import base64
import json
import re
import sys
from pathlib import Path

PKG = Path(__file__).resolve().parent / "package"
SPLIT = re.compile(r"[^\r\nA-Za-z0-9]?[a-z]+(?i:'s|'t|'re|'ve|'m|'ll|'d)?|[^\r\nA-Za-z0-9]?[A-Z]+[a-z]*(?i:'s|'t|'re|'ve|'m|'ll|'d)?"
                   r"|[0-9]{1,3}| ?[^\sA-Za-z0-9]+[\r\n/]*|\s*[\r\n]+|\s+(?!\S)|\s+")


def load(path):
    return {base64.b64decode(a): int(b) for a, b in (ln.split() for ln in Path(path).read_text().splitlines() if ln.strip())}


def count(text, ranks):
    assert text.isascii(), "non-ASCII text"
    n = 0
    for piece in SPLIT.findall(text):
        parts = [bytes([b]) for b in piece.encode()]
        while len(parts) > 1:
            best = min(range(len(parts) - 1), key=lambda i: ranks.get(parts[i] + parts[i + 1], 1 << 60))
            if parts[best] + parts[best + 1] not in ranks:
                break
            parts[best:best + 2] = [parts[best] + parts[best + 1]]
        n += len(parts)
    return n


def texts():
    m = json.loads((PKG / "package.json").read_text())
    rd = lambda p: (PKG / p).read_text(encoding="utf-8")
    yaml = [ln for ln in rd("gitops/environments/prod/nice-score.yaml").splitlines() if re.search("version:|tag:|commit:|threshold:", ln)]
    return {"services changelog, VERSION, contract line": rd("services/nice-score/CHANGELOG.entry.md") + "2.1.1\n  version: 2.1.1\n",
            "services commit and tag": m["services"]["message"] + "\n" + m["services"]["tag_message"],
            "gitops prod file (changed lines)": "\n".join(yaml).replace("{services_commit}", "0123456789abcdef0123456789abcdef01234567"),
            "gitops note and change record": rd("gitops/releases/rel-2026-12-08.md"),
            "gitops commit and tag": m["gitops"]["message"] + "\n" + m["gitops"]["tag_message"],
            "SleighTrack comment": rd("tracker/REL-2026-12.comment.md"),
            "SnowSpace page": rd("site/content/er-2026-12-1.md")}


if __name__ == "__main__":
    ranks = load(sys.argv[1])
    got = {k: count(v, ranks) for k, v in texts().items()}
    for k, v in got.items():
        print(f"{v:5} {k}")
    print(f"{sum(got.values()):5} total (o200k_base)")
