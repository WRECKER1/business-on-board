// Stands in for the server in the GitHub Pages preview.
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
    const root = location.pathname.slice(base.length).match(/^(standings|admin\/cohorts\/\d+)\//);
    if (!root) return say('Search and filters work on the real site, not in this preview.');
    const parts = [...data].filter(([, v]) => v).map(([k, v]) => k + '-' + v).sort().join('-');
    location.href = base + root[1] + '/' + (parts ? parts + '/' : '');
  } else say('This is a preview, so nothing was saved. It works on the real site.');
});
