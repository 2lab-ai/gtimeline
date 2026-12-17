import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const base = 'https://2lab-ai.github.io/gtimeline/'
const html = readFileSync('dist/index.html', 'utf8')
const tags = [...html.matchAll(/<(?:meta|link)\b[^>]*>/gi)].map(([tag]) =>
  Object.fromEntries([...tag.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, key, value]) => [key, value])),
)
const meta = (name) => tags.find((tag) => (tag.property ?? tag.name) === name)?.content

test('the initial HTML explains the viewer and supported exports without running scripts', () => {
  const body = html.split('<body>')[1].replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
  assert.equal(body.match(/<h1\b/g)?.length, 1)
  for (const feature of ['Timeline.json', 'Records.json', 'Semantic Location History', 'Google Maps']) {
    assert.ok(body.includes(feature), feature)
  }
})

test('the canonical URL, application, sharing metadata and sitemap identify one Pages directory', () => {
  assert.deepEqual(tags.filter(({ rel }) => rel === 'canonical').map(({ href }) => href), [base])
  assert.equal(meta('og:url'), base)
  const data = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])
  assert.equal(data['@type'], 'WebApplication')
  assert.equal(data.url, base)
  assert.equal(data.image, meta('og:image'))
  const sitemap = readFileSync('dist/sitemap.xml', 'utf8')
  assert.deepEqual([...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, url]) => url), [base])
})

test('social previews point to the published PNG and describe it for screen readers', () => {
  const url = meta('og:image')
  assert.ok(url?.startsWith(base))
  assert.equal(meta('twitter:image'), url)
  assert.ok(meta('og:image:alt') && meta('twitter:image:alt'))
  const png = readFileSync('dist/' + url.slice(base.length))
  assert.equal(png.toString('ascii', 1, 4), 'PNG')
  assert.equal(png.readUInt32BE(16), Number(meta('og:image:width')))
  assert.equal(png.readUInt32BE(20), Number(meta('og:image:height')))
})

test('email sharing has no recipients and shares only the public app URL', () => {
  const guide = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] ?? ''
  const links = [...guide.matchAll(/<a\b[^>]*\shref="(mailto:[^"]*)"/gi)]
    .map(([, href]) => href.replaceAll('&amp;', '&'))
  assert.deepEqual(links, [`mailto:?subject=gtimeline&body=${encodeURIComponent(base)}`])
})
