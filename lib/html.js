// Tiny HTML templating: every interpolated value is escaped unless it is already html`...`.
class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ESC[c]);
const render = (v) =>
  v instanceof Raw ? v.s : Array.isArray(v) ? v.map(render).join('') : v === null || v === undefined || v === false ? '' : esc(v);
export const html = (parts, ...vals) => new Raw(parts.reduce((out, p, i) => out + p + (i < vals.length ? render(vals[i]) : ''), ''));

export const fmtDate = (iso) => {
  if (!iso) return 'To be announced';
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00Z` : iso);
  return Number.isNaN(+d) ? iso : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
};

/** Accepts any normal YouTube link (or bare ID) and returns the 11-character video ID, or null. */
export function youtubeId(input = '') {
  const s = String(input).trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  const m = s.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})(?![\w-])/);
  return m ? m[1] : null;
}
