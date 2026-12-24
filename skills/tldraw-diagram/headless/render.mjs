import puppeteer from 'puppeteer-core'
import { build } from 'esbuild'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const [, , bodyPath, outTl, outPng, maxpx = '2000'] = process.argv
// Chrome/Chromium: CHROME_PATH env var first, then common macOS and Linux locations.
const findChrome = () => {
  if (process.env.CHROME_PATH) {
    fs.accessSync(process.env.CHROME_PATH, fs.constants.X_OK)
    return process.env.CHROME_PATH
  }
  const home = process.env.HOME || ''
  const c = [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    path.join(home, 'Applications/Google Chrome.app/Contents/MacOS/Google Chrome'),
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/snap/bin/chromium',
    '/opt/homebrew/bin/chromium',
    '/usr/local/bin/chromium',
  ]
  const cache = path.join(home, 'Library/Caches/ms-playwright')
  if (fs.existsSync(cache)) {
    for (const version of fs
      .readdirSync(cache)
      .filter((v) => /^chromium-\d+$/.test(v))
      .sort()
      .reverse()) {
      for (const arch of ['arm64', 'x64']) {
        c.push(
          path.join(
            cache,
            version,
            'chrome-mac-' + arch,
            'Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing',
          ),
        )
      }
    }
  }
  const hit = c.find((f) => f && fs.existsSync(f))
  if (!hit) {
    console.error(
      'error: Chrome/Chromium not found. Install Google Chrome or set CHROME_PATH=/path/to/chrome',
    )
    process.exit(1)
  }
  return hit
}
if (process.argv.includes('--find-chrome')) {
  console.log(findChrome())
  process.exit(0)
}
if (!bodyPath || !outTl || !outPng) {
  console.error(
    'usage: node render.mjs <body.js> <out.tldraw> <out.png> [maxpx]   |   node render.mjs --find-chrome',
  )
  process.exit(2)
}
const root = path.dirname(fileURLToPath(import.meta.url))
if (!Number.isSafeInteger(+maxpx) || +maxpx <= 64) throw Error('maxpx must be an integer above 64')
for (const file of [outTl, outPng]) {
  if (fs.existsSync(file)) throw Error('Output exists, choose a fresh name: ' + file)
}
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8')
const body = fs.readFileSync(bodyPath, 'utf8')
const code = bodyPath.endsWith('.json')
  ? 'const OPS = ' + JSON.stringify(JSON.parse(body).ops) + ';\n' + read('ops.js')
  : read('mcp-lib.js') + '\n' + body
const { outputFiles } = await build({
  absWorkingDir: root,
  entryPoints: ['app.jsx'],
  bundle: true,
  write: false,
  minify: true,
  outfile: 'app.js',
})
const b = await puppeteer.launch({ executablePath: findChrome(), headless: true })
try {
  const p = await b.newPage()
  await p.setViewport({ width: 1800, height: 1200 })
  // Serve the local bundle and packaged assets in memory without a listening socket.
  const origin = 'https://diagram.invalid'
  await p.setRequestInterception(true)
  p.on('request', (request) => {
    const url = new URL(request.url())
    if (['blob:', 'data:'].includes(url.protocol)) return request.continue()
    if (url.origin !== origin) return request.abort()
    if (url.pathname === '/')
      return request.respond({ contentType: 'text/html', body: '<!doctype html><div id="root"></div>' })
    const type = {
      '.woff2': 'font/woff2',
      '.svg': 'image/svg+xml',
      '.json': 'application/json',
      '.png': 'image/png',
    }[path.extname(url.pathname)]
    const file = path.join(root, 'node_modules/@tldraw/assets', url.pathname)
    if (!type || !fs.existsSync(file)) return request.abort()
    return request.respond({ contentType: type, body: fs.readFileSync(file) })
  })
  p.on('pageerror', (e) => console.error('pageerror', e.message))
  await p.goto(origin)
  for (const file of outputFiles) {
    if (file.path.endsWith('.css')) await p.addStyleTag({ content: file.text })
    else await p.addScriptTag({ content: file.text })
  }
  await p.waitForFunction('window.editor', { timeout: 30000 })
  const res = await p.evaluate(
    async (code, maxpx, checker) => {
      const editor = window.editor
      const fn = new Function('editor', `return (async()=>{${code}})()`)
      await fn(editor)
      await document.fonts.ready
      await new Promise((r) => setTimeout(r, 1500))
      // lints: overflowing geo labels, overlapping cards
      const lints = []
      const shapes = editor.getCurrentPageShapes()
      for (const s of shapes)
        if (s.type === 'geo' && s.props.growY > 0)
          lints.push('growY ' + s.id + ' ' + Math.round(s.props.growY))
      const cards = shapes
        .filter((s) => s.type === 'geo' && s.props.geo === 'rectangle')
        .map((s) => [s.id, editor.getShapePageBounds(s)])
      for (let i = 0; i < cards.length; i++)
        for (let j = i + 1; j < cards.length; j++)
          if (cards[i][1].collides(cards[j][1])) lints.push('overlap ' + cards[i][0] + ' ' + cards[j][0])
      const texts = shapes
        .filter((s) => s.type === 'text')
        .map((s) => [s.id, editor.getShapePageBounds(s)])
      for (const [tid, tb] of texts)
        for (const [cid, cb] of cards)
          if (tid !== cid + '_tl' && tid !== cid + '_tagt' && tb.collides(cb))
            lints.push('text-over-card ' + tid + ' ' + cid)
      const ids = [...editor.getCurrentPageShapeIds()]
      const bb = editor.getCurrentPageBounds()
      const scale = Math.min(2, (+maxpx - 1) / (Math.max(bb.w, bb.h) + 64))
      const img = await editor.toImageDataUrl(ids, {
        format: 'png',
        pixelRatio: 1,
        background: true,
        padding: 32,
        scale,
        darkMode: false,
      })
      return {
        n: ids.length,
        connectors: new Function('editor', checker)(editor),
        lints,
        png: img.url,
        w: img.width,
        h: img.height,
        tl: await window.serializeTldrawJson(editor),
      }
    },
    code,
    maxpx,
    read('../scripts/check-connectors.js'),
  )
  fs.mkdirSync(path.dirname(outTl), { recursive: true })
  fs.writeFileSync(outTl, res.tl, { flag: 'wx' })
  const png = Buffer.from(res.png.split(',')[1], 'base64')
  fs.writeFileSync(outPng, png, { flag: 'wx' })
  console.log(
    JSON.stringify({
      n: res.n,
      size: [png.readUInt32BE(16), png.readUInt32BE(20)],
      lints: res.lints,
      connectors: res.connectors,
    }),
  )
} finally {
  await b.close()
}
