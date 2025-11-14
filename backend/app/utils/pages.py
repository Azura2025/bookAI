from __future__ import annotations

def parse_page_range(expr: str | None):
    if not expr:
        return None
    parts = [p.strip() for p in expr.split(',') if p.strip()]
    ranges = []
    for part in parts:
        if '-' in part:
            a, b = part.split('-', 1)
            a = a.strip()
            b = b.strip()
            start = int(a) if a else 1
            end = int(b) if b else 10**9
            ranges.append((start, end))
        else:
            n = int(part)
            ranges.append((n, n))
    def contains(n: int) -> bool:
        return any(lo <= n <= hi for lo, hi in ranges)
    return contains

