---
name: pareto
description: Apply the Pareto 80/20 principle to research, learning, problem solving, and content. Use when researching or learning a topic fast, extracting the must-know facts, turning findings into a quick plan, triaging priorities, finding the vital few, or deciding what to cut or keep.
version: "1.0.0"
---

Lead with the verdict: the vital few and the first action, before any method talk.

## Outcome Contract

- Outcome: a ranked split of any list of units into the small share that produces most of the result, plus a first action on it. For research or learning, the units are questions, sources, or concepts, and the result is a short must-know brief and a quick plan.
- Done when: units carry a measurable weight, the cumulative line names which items cover ~80%, and the reply states what to do first and what is parked. For research, the brief names the few facts or concepts that unlock most of the topic, with a source each, plus the first plan step; the rest is parked.
- Evidence: `python3 scripts/pareto.py <csv>` output, or a stated weight table when no data exists.

## What 80/20 Means Here

- Outcomes skew: a small share of causes produces most of the result. It follows a power law, so the ratio is a shape, not two magic numbers; it can be 70/30 or 90/10.
- It is an observed tendency, not a quota: measure the split in the data at hand; if the list is flat, say so instead of forcing a cut.
- The two sides measure different things and need not sum to 100.
- Juran's correction: "vital few and useful many". The long tail is not worthless; it waits. Park it, name it, do not promise to never touch it.

## Method

1. List units (causes, bugs, sources, ideas, questions, concepts, sections) with one measurable weight each: count, cost, minutes, reach, decisions unblocked.
2. No data? Get one cheap proxy first: logs, traces, history, a paste from the user. Guessing the distribution defeats the point.
3. Sort by weight descending and compute cumulative share. Run `python3 scripts/pareto.py <csv>` when the list is on disk; `python3 scripts/pareto.py --selftest` proves the script.
4. Rank by frequency times severity when harm differs between items; a rare policy breach outranks a common cosmetic glitch.
5. Draw the line at the smallest prefix covering ~80%. That prefix is the plan. State what to do first and what is parked.

## Modes

- Research or learning task ("80/20 for this research/reading", "tìm hiểu nhanh", "what should I know before planning") → read `references/research.md`.
- Problem or quality work ("80% of bugs/failures/complaints") → read `references/problems.md`.
- Writing or content ("cut this article/post/script") → read `references/content.md`.

## Evidence Policy

Never fabricate a figure. Every number this skill quotes lives in `references/sources.md` with origin and date; check it there before repeating it. Figures from the user's own data outrank everything else.

## Defer to

- `learn` when the deliverable is a sourced deep dive or publish-ready notes, not a fast triage.
- `think` when the task is a design choice or trade-off verdict rather than narrowing a list.
- `to-plan` when the plan needs the full `.monows` phases, waves, and checks.
