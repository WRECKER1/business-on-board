// Builds a click-through copy of the demo for GitHub Pages: node scripts/preview.js <output folder> [/base-path/]
// Sample data only. There is no server behind it, so logins are simulated and nothing is saved.
import { spawn } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const [out, base = '/business-on-board/'] = process.argv.slice(2);
if (!out) { console.error('Usage: node scripts/preview.js <output folder> [/base-path/]'); process.exit(1); }
const port = 3456, origin = `http://localhost:${port}`;
const demo = spawn(process.execPath, ['scripts/demo.js'], { env: { ...process.env, PORT: port }, stdio: ['ignore', 'pipe', 'inherit'] });
process.on('exit', () => demo.kill());
await new Promise((ok, no) => { demo.stdout.once('data', ok); demo.once('exit', () => no(new Error('The demo did not start'))); });

const KEEP = /^\/(standings|admin\/cohorts\/\d+|admin\/(resources|testimonials|announcements))$/; // pages whose ?options change the content
/** Site address -> folder in the preview. */
const place = (href) => {
  const u = new URL(href, origin), q = KEEP.test(u.pathname) ? [...u.searchParams].filter(([, v]) => v).map(([k, v]) => `${k}-${v}`).sort() : [];
  return [...u.pathname.split('/'), q.join('-')].filter(Boolean).map((p) => `${p}/`).join('');
};
const unesc = (s) => s.replace(/&amp;/g, '&');
const isFile = (h) => /\.\w+$/.test(h.split(/[?#]/)[0]);

const pages = new Map();
async function crawl(cookie, starts, allowed) {
  const queue = [...starts];
  while (queue.length) {
    const href = queue.shift(), key = place(href);
    if (pages.has(key)) continue;
    const r = await fetch(origin + href, { headers: { cookie }, redirect: 'manual' });
    if (r.status !== 200 && r.status !== 403) throw new Error(`${href} answered ${r.status}`);
    const text = await r.text();
    pages.set(key, text);
    for (const [, h] of text.matchAll(/<a [^>]*?href="(\/[^"]*)"/g)) { const clean = unesc(h).split('#')[0]; if (!isFile(clean) && allowed.test(clean)) queue.push(clean); }
  }
}
const login = async (email) => (await fetch(`${origin}/login`, { method: 'POST', redirect: 'manual', headers: { origin }, body: new URLSearchParams({ email, password: 'demo-password' }) })).headers.getSetCookie()[0].split(';')[0];
const mods = ['', 1, 2, 3, 4, 5];
await crawl('', ['/', ...[1, 2].flatMap((c) => mods.map((m) => `/standings?cohort=${c}&module=${m}`))], /^\/(?!admin|portal|password)/);
await crawl(await login('participant@example.com'), ['/portal', '/password'], /^\/portal/);
await crawl(await login('admin@example.com'), ['/admin', ...[1, 2].flatMap((c) => mods.map((m) => `/admin/cohorts/${c}?module=${m}`))], /^\/admin/);

const chooser = `<div class="panelbox"><p><b>Preview: choose a view</b></p><div class="row"><a class="btn sm" href="/portal">Participant</a><a class="btn sm" href="/admin">Admin</a></div></div>`;
for (const [key, text] of pages) {
  const html = text
    .replace('<h1>Log in</h1>', `<h1>Log in</h1>${chooser}`)
    .replace(/<div class="demo">.*?<\/div>/, '')
    .replace(/<div class="video[^>]*>.*?<\/a><\/div>/g, '<div class="video novideo">Videos play on the real site after login</div>')
    .replace(/https:\/\/(www\.)?youtu(\.be|be\.com)\/[^"<\s]*/g, 'https://youtu.be/hidden-in-preview')
    .replace('<link rel="icon"', '<meta name="robots" content="noindex"><link rel="icon"')
    .replace(/<script src="\/app\.js[^>]*><\/script>/, (tag) => `${tag}<script src="/preview.js" data-base="${base}" defer></script>`)
    .replace(/\b(href|src|action)="(\/[^"]*)"/g, (_m, a, h) => {
      if (isFile(h)) return `${a}="${base}${h.slice(1)}"`;
      const hash = h.includes('#') ? h.slice(h.indexOf('#')) : '', p = place(unesc(h));
      return a === 'action' ? `${a}="${h}"` : `${a}="${base}${pages.has(p) ? p : p.replace(/[^/]+\/$/, '')}${/^\/enquire\?/.test(h) ? h.slice(8) : ''}${hash}"`;
    });
  if (/ytimg|data-video|youtube\.com\/watch/.test(html)) throw new Error(`A video is still in the preview: ${key}`);
  const file = join(out, key, 'index.html');
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
}
cpSync('public', out, { recursive: true });
writeFileSync(join(out, 'styles.css'), readFileSync('public/styles.css', 'utf8').replaceAll('url(/', `url(${base}`));
writeFileSync(join(out, '.nojekyll'), '');
writeFileSync(join(out, '404.html'), `<!DOCTYPE html><meta charset="utf-8"><title>Not in the preview</title><p>This page is not in the preview. <a href="${base}">Go to the home page</a></p>`);
writeFileSync(join(out, 'preview.js'), `// Stands in for the server in the GitHub Pages preview.
const base = document.currentScript.dataset.base;
const say = (text) => {
  document.querySelector('.flash')?.remove();
  const f = document.createElement('div'); f.className = 'flash'; f.setAttribute('role', 'status');
  const w = document.createElement('div'); w.className = 'wrap'; w.textContent = text; f.append(w);
  document.querySelector('.top').append(f);
};
if (location.pathname === base + 'enquire/' && location.search) {
  const q = new URLSearchParams(location.search), on = (name) => document.querySelectorAll('[name="' + name + '"]').forEach((i) => { i.checked = q.getAll(name).includes(i.value); });
  if (q.has('plan')) on('plan');
  on('modules');
  dispatchEvent(new Event('pageshow'));
}
document.addEventListener('submit', (e) => {
  if (e.defaultPrevented) return;
  e.preventDefault();
  const form = e.target, data = new FormData(form), action = form.getAttribute('action');
  if (action === '/login') location.href = base + (/^admin/i.test(data.get('email')) ? 'admin/' : 'portal/');
  else if (action === '/logout') location.href = base;
  else if (action === '/enquire' && form.method === 'get') location.href = base + 'enquire/?' + new URLSearchParams(data);
  else if (action === '/enquire') say('This is a preview, so your request was not sent.');
  else if (!form.method || form.method === 'get') {
    const root = location.pathname.slice(base.length).match(/^(standings|admin\\/cohorts\\/\\d+)\\//);
    if (!root) return say('Search and filters work on the real site, not in this preview.');
    const parts = [...data].filter(([, v]) => v).map(([k, v]) => k + '-' + v).sort().join('-');
    location.href = base + root[1] + '/' + (parts ? parts + '/' : '');
  } else say('This is a preview, so nothing was saved. It works on the real site.');
});
`);
console.log(`Saved ${pages.size} pages to ${out}`);
process.exit(0);
