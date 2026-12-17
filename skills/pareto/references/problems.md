# 80/20 for Problem Solving

Lead with the few failure modes that cause most of the damage, and the first fix.

## Vital-few error analysis

1. Pull about one hundred representative units: traces, tickets, failed runs, complaints. Under fifty has too little variety; past the point where new units surface no new categories, stop reading.
2. Annotate at least the first thirty by hand before letting a model cluster.
3. Cluster notes into four to seven failure categories. Rewrite model-suggested labels to be specific and distinguishable ("fee-less totals", not "quality issue").
4. Count, then rank by frequency times severity (severity tiers 1/3/10 for low/medium/high). Frequency alone lies.
5. The top categories are the plan. After fixing, promote each fixed category into a regression set so it cannot drift back.

One cycle fits in a few hours of one person. If it takes longer, the trace-viewing step is the bottleneck; fix that first.

## Subtraction: tools, steps, features

- More options dilute selection; the relation between option count and success is an inverted U, so there is a peak and it is usually well below the current count.
- Audit loop: log real usage → flag items used in under a tenth of runs → improve the description before removing (many are mislabeled, not useless) → consolidate overlapping items → remove one at a time, re-running verification after each.
- Addition rule: nothing new enters without a documented use case and a check that shows it is needed.

## Rejection pipeline (agent output)

- Gates beat hand-fixing: when output fails a test, linter, or contract, adjust the contract or prompt and regenerate; do not patch the artifact by hand.
- Spend a small share of effort on gates (tests, types, schemas) and let them absorb most of the failure volume automatically.
- Treat generated artifacts as disposable; the durable asset is the gate, not the output.

For the figures behind these rules, see `sources.md`.
