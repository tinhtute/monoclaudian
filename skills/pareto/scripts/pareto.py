#!/usr/bin/env python3
"""Pareto analysis on weighted items.

Input: CSV (`item,weight`) or TSV (`item<tab>weight`); `-` reads stdin.
A first line whose last field is non-numeric is treated as a header.
Weight is the last field and must be numeric.

Output: rows sorted by weight descending with cumulative share, a marker on
the smallest prefix covering the target share (default 0.80), and the
measured ratio "top N% of items cover M% of weight".

Options: `--cover 0.7` sets the target share; `--selftest` runs assertions.
"""
import csv
import math
import sys

COVER = 0.80

def load(text):
    """Parse item/weight rows. Fail with the line number on bad input."""
    lines = [ln for ln in text.splitlines() if ln.strip()]
    if not lines:
        raise SystemExit("no input rows")
    delim = "\t" if "\t" in lines[0] else ","
    if delim == ",":
        parsed = list(csv.reader(lines))
    else:
        parsed = [ln.split("\t") for ln in lines]
    start = 0
    if parsed and len(parsed[0]) >= 2:
        try:
            float(parsed[0][-1])
        except ValueError:
            start = 1
    rows = []
    for i, fields in enumerate(parsed[start:], start + 1):
        if len(fields) < 2:
            raise SystemExit(f"line {i}: expected item,weight, got {fields!r}")
        item = ",".join(fields[:-1]).strip()
        if not item:
            raise SystemExit(f"line {i}: empty item name")
        try:
            weight = float(fields[-1])
        except ValueError:
            raise SystemExit(f"line {i}: weight {fields[-1]!r} is not a number")
        if not math.isfinite(weight) or weight < 0:
            raise SystemExit(
                f"line {i}: weight {fields[-1]!r} must be a non-negative finite number"
            )
        rows.append((item, weight))
    if not rows:
        raise SystemExit("no data rows after header")
    return rows

def analyze(rows, cover=COVER):
    """Return (ranked table, count of vital-few rows). Ties keep input order."""
    ranked = sorted(enumerate(rows), key=lambda p: -p[1][1])
    total = sum(w for _, (_, w) in ranked)
    if total <= 0:
        raise SystemExit("total weight must be positive")
    table = []
    cum = 0.0
    for rank, (_, (item, w)) in enumerate(ranked, 1):
        cum += w
        table.append((rank, item, w, cum / total))
    marked = 0
    for rank, _item, _w, share in table:
        marked = rank
        if share >= cover:
            break
    return table, marked

def report(table, marked):
    out = [f"{'#':>3}  {'item':<28} {'weight':>10} {'cum%':>7}"]
    for rank, item, w, share in table:
        line = f"{rank:>3}  {item[:28]:<28} {w:>10g} {share * 100:>6.1f}%"
        if rank == marked:
            line += "  <-- vital few ends here"
        out.append(line)
    top_share = table[marked - 1][3]
    n, size = marked, len(table)
    out.append("")
    out.append(
        f"vital few: {n} of {size} items ({n / size * 100:.0f}% of items) "
        f"cover {top_share * 100:.0f}% of weight"
    )
    return "\n".join(out)

def selftest():
    rows = load("item,weight\nalpha,10\nbeta,4\ngamma,1\ndelta,1\nomega,1\n")
    table, marked = analyze(rows)
    assert marked == 2, marked
    assert abs(table[1][3] - 14 / 17) < 1e-9
    _, m1 = analyze(load("x,5\n"))
    assert m1 == 1
    t2, m2 = analyze(load("a,1\nb,1\n"))
    assert t2[0][1] == "a" and m2 == 2
    _, m3 = analyze(load("9,1\n"))
    assert m3 == 1
    rows4 = load("bug,weight\nalpha,10\n")
    assert len(rows4) == 1 and rows4[0][0] == "alpha"
    rows5 = load("\nitem,weight\n\nalpha,10\n\nbeta,4\n\n")
    assert rows5 == [("alpha", 10.0), ("beta", 4.0)], rows5
    for bad in ("a,-1\n", "a,nan\n", "a,inf\n"):
        try:
            load("item,weight\n" + bad)
        except SystemExit:
            pass
        else:
            raise AssertionError(f"accepted invalid weight: {bad!r}")
    print("PASS pareto.py selftest")

def main():
    argv = sys.argv[1:]
    if argv and argv[0] == "--selftest":
        selftest()
        return
    cover = COVER
    if "--cover" in argv:
        i = argv.index("--cover")
        cover = float(argv[i + 1])
        del argv[i:i + 2]
    if not argv:
        raise SystemExit(__doc__)
    path = argv[0]
    text = sys.stdin.read() if path == "-" else open(path, encoding="utf-8").read()
    table, marked = analyze(load(text), cover)
    print(report(table, marked))

if __name__ == "__main__":
    main()
