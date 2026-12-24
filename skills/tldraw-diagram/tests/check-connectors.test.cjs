const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const check = new Function('editor', readFileSync(require.resolve('../scripts/check-connectors.js'), 'utf8'));

function report(vertices) {
  const shapes = [
    { id: 'shape:route', type: 'arrow', props: { kind: 'elbow', bend: 0 } },
    { id: 'hit', type: 'geo', y: 70 },
    { id: 'edge', type: 'geo', y: 98 },
    { id: 'bound', type: 'geo', y: 70 },
    { id: 'label', type: 'text', y: 70 },
  ];
  return check({
    getCurrentPageShapeIds: () => shapes.map(s => s.id),
    getShape: id => shapes.find(s => s.id === id),
    getShapePageBounds: id => ({ x: 2050, y: shapes.find(s => s.id === id).y, w: 90, h: 60 }),
    getBindingsFromShape: () => [{ toId: 'bound' }],
    getShapeGeometry: () => ({ vertices }),
    getShapePageTransform: () => ({ applyToPoint: p => ({ x: p.x + 2000, y: p.y + 100 }) }),
  });
}

test('long translated arrow crosses only the unbound card interior', () => {
  assert.match(report([{ x: 0, y: 0 }, { x: 12000, y: 0 }]), /diagonals=0 through=hit$/);
});

test('elbow follows its legs instead of the chord', () => {
  assert.match(report([{ x: 0, y: 0 }, { x: 0, y: -50 }, { x: 200, y: -50 }]), /diagonals=0 through=none$/);
});

test('diagonal is reported even when it misses the cards', () => {
  assert.match(report([{ x: 0, y: 0 }, { x: 20, y: 20 }]), /diagonals=1 through=none$/);
});
