# Sources and Evidence

Every figure this skill may quote, with origin and access date (2026-12-16). The user's own data outranks this table.

## The principle

| Claim | Source | Confidence |
|---|---|---|
| Origin: Pareto 1906 (`Cours d'économie politique`, ~80% of Italy's land held by 20% of people); Juran 1941 applied it to quality; later renamed "vital few and useful many" | [Wikipedia: Pareto principle](https://en.wikipedia.org/wiki/Pareto_principle) | high |
| It follows a power law (α ≈ 1.16 for 80/20); real ratios vary (70/30, 90/10); the two sides need not sum to 100; it is a rule of thumb, not a law | same | high |
| Microsoft: fixing the top 20% of most-reported bugs removed 80% of related errors and crashes | Wikipedia citing Microsoft | high (secondary) |

## Applied to agents and LLM work

| Claim | Source | Confidence |
|---|---|---|
| Three failure modes usually carry 60–80% of LLM bug volume; ~100-trace recipe, annotate 30 by hand, frequency × severity; one cycle 3–5 hours. The page's 41% → 94% worked example is invented to show the method: never quote it as a result | [aievals.co: The 60-80% rule](https://www.aievals.co/learn/error-analysis/the-60-80-rule), 2026-11-07 | high (builds on Hamel Husain's field guide) |
| Agents with 20+ tools misselect more than with 5–8; ToolBench: models fail by wrong selection, not missing tools; inverted-U between tool count and success | [MindStudio: Subtraction principle](https://www.mindstudio.ai/blog/subtraction-principle-agent-harness-optimization), 2026-05-06 | medium (cites an unnamed 2024 study) |
| Most prompts are ~10x longer than needed; empty-prompt test-driven context addition; 500→50 tokens saves 4.5M tokens/day at 10k conversations | [LangWatch: Need-based context engineering](https://langwatch.ai/blog/need-based-context-engineering-let-tests-tell-you-what-your-ai-agent-actually-needs), 2025-10-15 | medium |
| AI-heavy teams merge 98% more PRs but review time +91%, PR size +154%; bottleneck moved to review | [tarekalaaddin.com: 80/20 in AI agents](https://www.tarekalaaddin.com/blog/pareto-principle-80-20-rule-ai-agents), 2026-03-12 | medium (quotes Addy Osmani; not checked against the original) |
| ~20% of agent-generated code reaching production by design; gates over hand-patching | [dev.to: Rejection pipelines](https://dev.to/matheuscamarques/the-8020-rule-of-ai-engineering-why-rejection-pipelines-make-agentic-systems-work-4obn), 2026-09-02 | medium (author's own metric) |
| "we recommend finding the simplest solution possible, and only increasing complexity when needed" | [Anthropic: Building effective agents](https://www.anthropic.com/engineering/building-effective-agents), 2024-12-19 | high |

## The concept's source

| Claim | Source | Confidence |
|---|---|---|
| "Most of what gets said about a topic is repetition"; the settled/current/emerging split; relevance floor before scoring; dates from the source itself; frontier needs reach plus outlier; failed sources named, never aborting the sweep | [danielmiessler/lifeos Pareto](https://github.com/danielmiessler/lifeos/blob/main/LifeOS/install/skills/Pareto/SKILL.md), v1.0.1.0, accessed 2026-12-21 | high (primary) |

## Not verified

- The unnamed 2024 tool-selection study, the Osmani/Stack Overflow figures, and the dev.to production ratio are secondhand; the originals were not opened.
- The "top 5" framing of these five skills came from one search provider's index on 2026-12-16 (others were down), not a market survey.
