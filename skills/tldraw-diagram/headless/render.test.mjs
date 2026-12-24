import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'

const dir = mkdtempSync(join(tmpdir(), 'diagram-'))
console.log(dir)
for (const input of [
  'examples/workflow.example.js',
  'examples/workflow-curve.example.js',
  'examples/architecture.example.js',
  '../assets/architecture.ops.json',
  'examples/font-test.js',
  'examples/pacelc.body.js',
  'examples/soft-box.example.js',
]) {
  test(input, () => {
    const stem = join(dir, input.split('/').pop())
    const render = () =>
      execFileSync('bash', ['draw.sh', input, stem, '850'], {
        stdio: 'pipe',
        encoding: 'utf8',
        timeout: 45000,
      })
    const report = JSON.parse(render())
    const png = readFileSync(stem + '.png')
    assert.equal(png.toString('ascii', 1, 4), 'PNG')
    assert.deepEqual(report.size, [png.readUInt32BE(16), png.readUInt32BE(20)])
    assert.ok(Math.max(png.readUInt32BE(16), png.readUInt32BE(20)) <= 850)
    const doc = JSON.parse(readFileSync(stem + '.tldraw'))
    assert.ok(report.n > 0)
    assert.equal(doc.records.filter((r) => r.typeName === 'shape').length, report.n)
    if (input.endsWith('.json')) assert.equal(report.connectors.split('\n').length, 5)
    console.log(report.n, report.lints)
    assert.throws(render, /Output exists/)
  })
}
