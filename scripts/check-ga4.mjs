import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const ga4 = await readFile(new URL('../public/ga4.js', import.meta.url), 'utf8');

const checks = [
  [/<script src="\.\/ga4\.js"><\/script>/, 'public entry loads GA4'],
  [/const measurementId = 'G-R7C8CHD45C'/, 'GA4 measurement ID'],
  [/window\.gtag\('config', measurementId, \{ send_page_view: true \}\)/, 'GA4 page-view-only config'],
  [/https:\/\/www\.googletagmanager\.com\/gtag\/js\?id=\$\{measurementId\}/, 'gtag loader'],
  [/localhost\|127\\.0\\.0\\.1/, 'local preview guard'],
];
for (const [pattern, label] of checks) {
  if (!pattern.test(`${html}\n${ga4}`)) throw new Error(`GA4 static check failed: ${label}`);
}
console.log('GA4 static check passed');
