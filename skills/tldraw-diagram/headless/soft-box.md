# Style: soft-box

Loose flow map: who talks to whom. One idea per diagram, no prose.

## Canvas

- Light background, `draw` font. No title, subtitle or bands: call `finish()` with no title.
- Cards sit on a loose grid (≈ 470px column pitch, ≈ 255px row pitch); align centers, not edges.

## Cards

- `box(id, cx, cy, label, color)`: rectangle, `draw` border (soft rounded corners) in `color`, `fill:'solid'` (light tint of the same color).
- One short label (1–3 words), centered both ways, in the same color as the border. No pill tags, no body lines.
- Size 200–260 × 80; width ≈ 15px per char + 60, min 200. All cards the same height.

## Color

One color per card role; neighbors differ.

| Role | Color |
|---|---|
| router, store, entry | `light-blue` (sky blue boxes) |
| lead, hub | `orange` |
| gate, pre-check | `yellow` (reads as light orange) |
| person, owner | `violet` |
| supervisor, report, failure | `light-red` |
| workers, runs, success | `green` |

## Arrows

- `link(a, b, color, {label})`: thin (`size:'s'`), solid, straight (no `elbow`). Default `grey`.
- Color an arrow only for a control or return path (`red` route/findings, `blue` hand-back); keep the rest grey.
- Labels: one short word (`route`, `brief`, `verify`, `đọc`).
- A pair of opposite arrows between two cards gets `bend` ±20 so both show; `selfLoop(id)` for a card that feeds itself.
- Bind both ends; use `from`/`to` anchors to offset parallel arrows.

## Checks before delivery

- Export the PNG and look at it: every label inside its box, no box overlap, every arrowhead and arrow label visible.
- `lints` from `draw.sh` is `[]`.
