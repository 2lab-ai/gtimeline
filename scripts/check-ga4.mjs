import { strict as assert } from 'node:assert'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'

const base = 'https://2lab-ai.github.io/gtimeline/'
const html = await readFile(new URL('../dist/index.html', import.meta.url), 'utf8')
const loader = await readFile(new URL('../dist/ga4.js', import.meta.url), 'utf8')
const framePage = await readFile(new URL('../dist/analytics/index.html', import.meta.url), 'utf8')

function run(href, referrer = '', embedded = false) {
  const nodes = []
  const window = { location: new URL(href) }
  window.top = embedded ? {} : window
  const target = { appendChild: (node) => nodes.push(node) }
  const document = { body: target, head: target, referrer, createElement: (tag) => ({ tag }) }
  runInNewContext(loader, { window, document, URL })
  assert.equal(window.gtag, undefined)
  assert.equal(window.dataLayer, undefined)
  return { nodes }
}

test('the Pages build keeps the interactive viewer alongside the static guide', async () => {
  const entry = html.match(/<script\b[^>]*type="module"[^>]*src="(\.\/assets\/[^"]+\.js)"/)?.[1]
  assert.ok(entry, 'missing Vite application module')
  assert.ok((await readFile(new URL('../dist/' + entry, import.meta.url))).length)
})

test('the Pages build loads the local GA4 guard once', () => {
  assert.equal(html.match(/<script\b[^>]*src="\.\/ga4\.js"[^>]*>/g)?.length, 1)
  assert.doesNotMatch(html, /googletagmanager\.com|google-analytics\.com/)
})

test('file URLs, previews, other routes and embedded copies load no analytics', () => {
  for (const href of [
    'file:///tmp/private/index.html', 'http://localhost:5173/gtimeline/',
    'https://preview.example/gtimeline/', 'http://2lab-ai.github.io/gtimeline/',
    'https://2lab-ai.github.io:444/gtimeline/', 'https://2lab-ai.github.io/',
    base + 'index.html', base + 'private.json', base.slice(0, -1),
  ]) assert.deepEqual(run(href).nodes, [], href)
  assert.deepEqual(run(base, '', true).nodes, [])
})

// Run the frame page's own script the way the sandbox does: reading document.cookie throws there.
function runFrame(name, { top = {}, referrer = 'https://2lab-ai.github.io/' } = {}) {
  const added = []
  const document = { referrer, head: { append: (node) => added.push(node) }, createElement: (tag) => ({ tag }) }
  Object.defineProperty(document, 'cookie', { configurable: true, get() { throw new Error('SecurityError') } })
  const window = { name, top }
  if (top === 'self') window.top = window
  const script = framePage.match(/<script>([\s\S]*?)<\/script>/)[1]
  runInNewContext(script, { window, document, Date, URL })
  return { added, document, events: JSON.parse(JSON.stringify((window.dataLayer ?? []).map((args) => Array.from(args)))) }
}

test('the viewer adds one sandboxed frame at a real address and passes only the referrer origin', () => {
  const { nodes } = run(
    base + '?email=private@example.org#location-secret',
    'https://user:pass@ref.example:8443/private?key=secret#secret',
  )
  assert.equal(nodes.length, 1)
  const [frame] = nodes
  assert.equal(frame.tag, 'iframe')
  assert.equal(frame.sandbox, 'allow-scripts')
  // The frame checks this to see that the viewer embeds it. It holds no path or query.
  assert.equal(frame.referrerPolicy, 'origin')
  assert.equal(frame.hidden, true)
  // From about:srcdoc Google's tag loads but never sends the visit.
  assert.equal(frame.srcdoc, undefined)
  assert.equal(frame.src, base + 'analytics/')
  assert.equal(frame.name, 'https://ref.example:8443')
})

test('the frame queues one canonical page view with ads disabled, and cookies read as empty', () => {
  const { added, document, events } = runFrame('https://ref.example:8443')
  assert.equal(document.cookie, '')
  assert.deepEqual(events.map(([command]) => command), ['consent', 'js', 'config', 'event'])
  assert.deepEqual(events[0], ['consent', 'default', {
    ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied',
  }])
  assert.deepEqual(events[2], ['config', 'G-R7C8CHD45C', {
    send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false,
    page_location: base, page_title: 'gtimeline', page_referrer: 'https://ref.example:8443',
  }])
  assert.deepEqual(events[3], ['event', 'page_view', { send_to: 'G-R7C8CHD45C' }])
  assert.deepEqual(added.map(({ src }) => src), ['https://www.googletagmanager.com/gtag/js?id=G-R7C8CHD45C'])
  assert.match(framePage, /<meta name="robots" content="noindex"/)
  assert.match(framePage, /<meta name="referrer" content="no-referrer"/)
})

test('opened on its own, the frame page loads nothing', () => {
  const { added, events } = runFrame('', { top: 'self' })
  assert.deepEqual(added, [])
  assert.deepEqual(events, [])
})

test('embedded by any other site, the frame page loads nothing', () => {
  for (const referrer of ['', 'https://evil.example/', 'https://2lab-ai.github.io.evil.example/', 'http://2lab-ai.github.io/']) {
    const { added, events } = runFrame('https://third.example/path?token=secret#fragment', { referrer })
    assert.deepEqual(added, [], referrer)
    assert.deepEqual(events, [], referrer)
  }
})

test('the frame reports at most an origin, whatever name it is given', () => {
  const { events } = runFrame('https://user:pass@third.example/path?token=secret#fragment')
  assert.equal(events[2][2].page_referrer, 'https://third.example')
})

test('invalid and local referrers are omitted', () => {
  for (const referrer of ['file:///tmp/sensitive.json', 'data:text/plain,secret', 'bad-url', '']) {
    const { nodes } = run(base, referrer)
    assert.equal(nodes.length, 1)
    assert.equal(nodes[0].name, '')
  }
  for (const name of ['file:///tmp/sensitive.json', 'data:text/plain,secret', 'https://', 'bad-url', '']) {
    assert.equal(runFrame(name).events[2][2].page_referrer, '', name)
  }
})
