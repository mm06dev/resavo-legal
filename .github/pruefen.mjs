// Prüft die Website, bevor sie live geht: node .github/pruefen.mjs
// 1. Jeder interne Link, jedes Bild, jede Schrift und jede Sprungmarke muss es geben.
// 2. Jede Seite wird in Chrome am Computer und am Handy geöffnet: keine Skriptfehler,
//    keine fehlenden Dateien, nichts ragt seitlich heraus, das Menü geht auf und zu.
// Fremde Seiten (App Store, Lizenzen) bleiben außen vor, sie wären mal da und mal nicht.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, extname, join, normalize, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const problems = [];
const files = readdirSync(root, { recursive: true }).filter((f) => !f.startsWith('.') && !f.includes('node_modules'));
const pages = files.filter((f) => f.endsWith('.html'));
const source = Object.fromEntries(pages.map((p) => [p, readFileSync(join(root, p), 'utf8')]));
const idsOf = (html) => new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));

/** Datei zu einem Verweis, oder undefined bei fremden Adressen. */
function resolve(from, link) {
  const url = new URL(link, `https://resavo.app/${from}`);
  if (url.host !== 'resavo.app' || !url.protocol.startsWith('http')) return undefined;
  const path = decodeURIComponent(url.pathname).slice(1);
  return { path: path === '' || path.endsWith('/') ? `${path}index.html` : path, anchor: decodeURIComponent(url.hash.slice(1)) };
}

function check(from, link) {
  const target = resolve(from, link);
  if (!target) return;
  const full = join(root, target.path);
  if (!existsSync(full) || !statSync(full).isFile()) problems.push(`${from}: ${link} gibt es nicht`);
  else if (target.anchor && source[target.path] && !idsOf(source[target.path]).has(target.anchor)) {
    problems.push(`${from}: Sprungmarke ${link} gibt es nicht`);
  }
}

for (const [page, html] of Object.entries(source)) {
  for (const [, link] of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) check(page, link);
  for (const [, link] of html.matchAll(/property="og:(?:image|url)" content="([^"]+)"/g)) check(page, link);
  if (!/<title>[^<]+<\/title>/.test(html)) problems.push(`${page}: Seitentitel fehlt`);
}
for (const css of files.filter((f) => f.endsWith('.css'))) {
  for (const [, link] of readFileSync(join(root, css), 'utf8').matchAll(/url\(["']?([^"')]+)["']?\)/g)) {
    if (!link.startsWith('data:')) check(css, link);
  }
}
if (existsSync(join(root, 'sitemap.xml'))) {
  for (const [, link] of readFileSync(join(root, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)) check('sitemap.xml', link);
}

// ── Im Browser ──────────────────────────────────────────────────────────────
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const server = createServer((request, response) => {
  let path = normalize(decodeURIComponent(new URL(request.url, 'http://x').pathname)).slice(1);
  if (path === '' || path.endsWith('/')) path += 'index.html';
  const full = join(root, path);
  if (relative(root, full).startsWith('..') || !existsSync(full) || !statSync(full).isFile()) return response.writeHead(404).end();
  response.writeHead(200, { 'Content-Type': TYPES[extname(path)] ?? 'application/octet-stream' }).end(readFileSync(full));
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const base = `http://127.0.0.1:${server.address().port}/`;

const chromePath = ['/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(existsSync);
if (!chromePath) throw new Error('Google Chrome nicht gefunden');
const profile = mkdtempSync(join(tmpdir(), 'pruefen-'));
const chrome = spawn(chromePath, ['--headless=new', '--no-sandbox', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', 'about:blank']);
const browserUrl = await new Promise((done, fail) => {
  let text = '';
  chrome.stderr.on('data', (chunk) => {
    text += chunk;
    const match = text.match(/ws:\/\/\S+/);
    if (match) done(match[0]);
  });
  chrome.on('exit', () => fail(new Error(`Chrome startet nicht: ${text}`)));
});
const targets = await (await fetch(`http://${new URL(browserUrl).host}/json/list`)).json();
const socket = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((done) => socket.addEventListener('open', done));
let id = 0;
let events = [];
const waiting = new Map();
socket.addEventListener('message', ({ data }) => {
  const message = JSON.parse(data);
  if (message.id) waiting.get(message.id)(message.result ?? {});
  else events.push(message);
});
const send = (method, params = {}) => new Promise((done) => { waiting.set(++id, done); socket.send(JSON.stringify({ id, method, params })); });
const run = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.value;
const pause = (ms) => new Promise((done) => setTimeout(done, ms));

for (const domain of ['Page', 'Runtime', 'Network']) await send(`${domain}.enable`);
for (const page of pages) {
  for (const [name, width, height] of [['Computer', 1440, 850], ['Handy', 390, 780], ['kleines Handy', 320, 600]]) {
    const where = `${page} (${name})`;
    events = [];
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 500 });
    await send('Page.navigate', { url: base + page });
    for (let i = 0; i < 100 && !events.some((e) => e.method === 'Page.loadEventFired'); i++) await pause(50);
    // Bilder, die erst beim Scrollen laden, jetzt schon holen.
    await run(`Promise.all([...document.images].map((i) => { i.loading = 'eager'; return i.decode().catch(() => {}); })).then(() => 1)`);
    await pause(200);

    for (const { method, params } of events) {
      if (method === 'Runtime.exceptionThrown') problems.push(`${where}: Skriptfehler ${params.exceptionDetails.exception?.description ?? params.exceptionDetails.text}`);
      if (method === 'Network.responseReceived' && params.response.status >= 400) problems.push(`${where}: ${params.response.url.replace(base, '')} fehlt`);
    }
    const broken = await run(`[...document.images].filter((i) => !i.naturalWidth).map((i) => i.getAttribute('src')).join(', ')`);
    if (broken) problems.push(`${where}: Bild lädt nicht: ${broken}`);
    const over = await run('document.documentElement.scrollWidth - innerWidth');
    if (over === undefined) problems.push(`${where}: Seite antwortet nicht`);
    if (over > 0) problems.push(`${where}: ragt ${over} px seitlich heraus`);
    if (width < 900) {
      const menu = await run(`(() => { const b = document.querySelector('.burger'); if (!b) return 'ok';
        const open = () => b.getAttribute('aria-expanded'); b.click(); const first = open(); b.click(); return first === 'true' && open() === 'false' ? 'ok' : 'kaputt'; })()`);
      if (menu !== 'ok') problems.push(`${where}: Menü geht nicht auf und zu`);
    }
  }
}
socket.close();
chrome.removeAllListeners('exit');
await new Promise((done) => { chrome.on('exit', done); chrome.kill(); });
server.close();
rmSync(profile, { recursive: true, force: true, maxRetries: 5 });

if (problems.length) {
  console.error(`${problems.length} Problem(e):\n${[...new Set(problems)].map((p) => `- ${p}`).join('\n')}`);
  process.exit(1);
}
console.log(`Alles in Ordnung: ${pages.length} Seiten am Computer und am Handy geprüft.`);
