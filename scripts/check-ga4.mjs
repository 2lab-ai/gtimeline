import { strict as assert } from 'node:assert'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'

const base = 'https://2lab-ai.github.io/gtimeline/'
const html = await readFile(new URL('../dist/index.html', import.meta.url), 'utf8')
const loader = await readFile(new URL('../dist/ga4.js', import.meta.url), 'utf8')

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

test('the isolated document queues one canonical page view with ads disabled', () => {
  const { nodes } = run(
    base + '?email=private@example.org#location-secret',
    'https://user:pass@ref.example:8443/private?key=secret#secret',
  )
  assert.equal(nodes.length, 1)
  const [frame] = nodes
  assert.equal(frame.tag, 'iframe')
  assert.equal(frame.sandbox, 'allow-scripts')
  assert.equal(frame.referrerPolicy, 'no-referrer')
  assert.equal(frame.hidden, true)
  assert.doesNotMatch(frame.srcdoc, /private|secret|user:pass/)
  assert.ok(frame.srcdoc.includes('<base href="' + base + '">'))
  assert.match(frame.srcdoc, /<meta name="referrer" content="no-referrer">/)
  const scripts = [...frame.srcdoc.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)]
  assert.equal(scripts.length, 2)
  assert.match(scripts[1][1], /src="https:\/\/www\.googletagmanager\.com\/gtag\/js\?id=G-R7C8CHD45C"/)
  const context = {}
  runInNewContext(scripts[0][2], context)
  const events = JSON.parse(JSON.stringify(context.dataLayer.map((args) => Array.from(args))))
  assert.deepEqual(events.map(([command]) => command), ['consent', 'js', 'config', 'event'])
  assert.deepEqual(events[0], ['consent', 'default', {
    ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied',
  }])
  assert.deepEqual(events[2], ['config', 'G-R7C8CHD45C', {
    send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false,
    page_location: base, page_title: 'gtimeline', page_referrer: 'https://ref.example:8443',
  }])
  assert.deepEqual(events[3], ['event', 'page_view', { send_to: 'G-R7C8CHD45C' }])
})

test('invalid and local referrers are omitted from the analytics frame', () => {
  for (const referrer of ['file:///tmp/sensitive.json', 'data:text/plain,secret', 'bad-url', '']) {
    const { nodes } = run(base, referrer)
    assert.equal(nodes.length, 1)
    assert.doesNotMatch(nodes[0].srcdoc, /sensitive|secret|file:\/(?:\/|\b)|data:text/)
    const script = [...nodes[0].srcdoc.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)][0][1]
    const context = {}
    runInNewContext(script, context)
    const config = Array.from(context.dataLayer[2])[2]
    assert.equal(config.page_referrer, '')
  }
})
