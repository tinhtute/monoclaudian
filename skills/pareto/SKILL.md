---
name: pareto
description: Apply the Pareto 80/20 principle to research, problem solving, and content. Use for triage, prioritizing, finding the vital few, deciding what to cut or keep.
version: "1.0.0"
---

Lead with the verdict: the vital few and the first action, before any method talk.

## Outcome Contract

- Outcome: a ranked split of any list of units into the small share that produces most of the result, plus a first action on it.
- Done when: units carry a measurable weight, the cumulative line names which items cover ~80%, and the reply states what to do first and what is parked.
- Evidence: `python3 scripts/pareto.py <csv>` output, or a stated weight table when no data exists.

## What 80/20 Means Here

- Outcomes skew: a small share of causes produces most of the result. It follows a power law, so the ratio is a shape, not two magic numbers; it can be 70/30 or 90/10.
- The two sides measure different things and need not sum to 100.
- Juran's correction: "vital few and useful many". The long tail is not worthless; it waits. Park it, name it, do not promise to never touch it.

## Method

1. List units (causes, bugs, sources, ideas, sections) with one measurable weight each: count, cost, minutes, reach.
2. No data? Get one cheap proxy first: logs, traces, history, a paste from the user. Guessing the distribution defeats the point.
3. Sort by weight descending and compute cumulative share. Run `python3 scripts/pareto.py <csv>` when the list is on disk; `python3 scripts/pareto.py --selftest` proves the script.
4. Rank by frequency times severity when harm differs between items; a rare policy breach outranks a common cosmetic glitch.
5. Draw the line at the smallest prefix covering ~80%. That prefix is the plan. State what to do first and what is parked.

## Modes

- Research task ("80/20 for this research/reading") → read `references/research.md`.
- Problem or quality work ("80% of bugs/failures/complaints") → read `references/problems.md`.
- Writing or content ("cut this article/post/script") → read `references/content.md`.

## Evidence Policy

Never fabricate a figure. Every number this skill quotes lives in `references/sources.md` with origin and date; check it there before repeating it. Figures from the user's own data outrank everything else.

## Defer to

- `Research kỹ thuật có nguồn` when the deliverable is a sourced answer to a question, not a triage of units.
- `pstack-sharpen` when the task needs to go deeper, not narrower.
- `pstack-figure-it-out` when the work is a large multi-part change needing an auditable playbook.
