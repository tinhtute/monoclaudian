// How every arrow on this page routes, read from the geometry the canvas draws.
//
//   bash scripts/tl.sh exec <file>.tldraw scripts/check-connectors.js
//
// One line per arrow:
//   kind       arc | elbow
//   bend       the arc's perpendicular offset; 0 is a straight line
//   vertices   geometry points: 2 is a straight arrow, a curve samples to ~10-60
//   diagonals  segments that run on neither axis. For an elbow this must be 0; for an arc it is
//              how curvy the line is, so ignore it
//   through    the id of a card the arrow passes through that it is not bound to. This is the one
//              number that matters: a clean diagram prints `through=none` on every line.
//
// A card is a geo or note at least 80x40. Score its axis-aligned page bounds.

const shapes = [...editor.getCurrentPageShapeIds()].map((id) => editor.getShape(id)).filter(Boolean);
const arrows = shapes.filter((s) => s.type === 'arrow');
if (arrows.length === 0) return 'no arrows on this page';

const boxes = shapes
  .filter((s) => s.type === 'geo' || s.type === 'note')
  .map((s) => {
    const b = editor.getShapePageBounds(s.id);
    return b ? { id: s.id, x: b.x, y: b.y, w: b.w, h: b.h } : null;
  })
  .filter((b) => b !== null && b.w >= 80 && b.h >= 40);

// Clip the segment to the open interior, allowing 2 page units for edge contact.
// Sampling at fixed intervals can skip a narrow crossing on a long connector.
function crosses(a, b, box) {
  let enter = 0, exit = 1;
  for (const axis of ['x', 'y']) {
    const low = box[axis] + 2;
    const high = box[axis] + (axis === 'x' ? box.w : box.h) - 2;
    const delta = b[axis] - a[axis];
    if (delta === 0) {
      if (a[axis] <= low || a[axis] >= high) return false;
      continue;
    }
    const t1 = (low - a[axis]) / delta;
    const t2 = (high - a[axis]) / delta;
    enter = Math.max(enter, Math.min(t1, t2));
    exit = Math.min(exit, Math.max(t1, t2));
    if (enter >= exit) return false;
  }
  return true;
}

const lines = [];
for (const arrow of arrows) {
  const bound = new Set(editor.getBindingsFromShape(arrow.id, 'arrow').map((b) => b.toId));
  const geom = editor.getShapeGeometry(arrow);
  const transform = editor.getShapePageTransform(arrow);
  const pts = geom.vertices.map((v) => transform.applyToPoint(v));
  if (pts.length < 2) throw new Error('Missing connector geometry: ' + arrow.id);
  const through = new Set();
  let diagonals = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    if (Math.abs(a.x - b.x) > 0.6 && Math.abs(a.y - b.y) > 0.6) diagonals++;
    for (const box of boxes) {
      if (!bound.has(box.id) && crosses(a, b, box)) through.add(box.id);
    }
  }
  const p = arrow.props;
  lines.push(
    `${arrow.id.replace(/^shape:/, '')} kind=${p.kind} bend=${p.bend} vertices=${pts.length} diagonals=${diagonals} through=${[...through].join(',') || 'none'}`,
  );
}
return lines.join('\n');
