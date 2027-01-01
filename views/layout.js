import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { html, youtubeId } from '../lib/html.js';
import { COLORS } from '../lib/content.js';

// A short code that changes when the styles or scripts change, so browsers never keep an old copy.
const version = (() => {
  try { return ['styles.css', 'app.js'].reduce((h, f) => h.update(readFileSync(new URL(`../public/${f}`, import.meta.url))), createHash('sha256')).digest('hex').slice(0, 8); }
  catch { return (process.env.VERCEL_GIT_COMMIT_SHA || '1').slice(0, 8); } // Vercel serves public files separately
})();
const NAV = [['/modules', 'Modules'], ['/professor', 'Professor'], ['/standings', 'Standings'], ['/testimonials', 'Testimonials'], ['/pricing', 'Pricing']];
export const MESSAGES = {
  saved: 'Changes saved.', created: 'Created.', deleted: 'Deleted.', declined: 'Request marked as declined.',
  pw: 'Your password has been changed.', out: 'You have been logged out.', quoted: 'Request marked as priced.',
};

const logo = (to = '/') => html`<a class="logo" href="${to}"><svg viewBox="0 0 32 32" aria-hidden="true"><rect x="1" y="1" width="14" height="14" rx="3" class="l1"/><rect x="17" y="1" width="14" height="14" rx="3" class="l2"/><rect x="1" y="17" width="14" height="14" rx="3" class="l3"/><circle cx="24" cy="24" r="7" class="l4"/></svg><span>Business <b>on Board</b></span></a>`;

export function page(ctx, { title, desc, body, side, wide }) {
  const { user, path, settings, demo, msg } = ctx;
  const link = ([to, label]) => html`<a href="${to}" ${path === to || (to !== '/' && path.startsWith(`${to}/`)) ? html`aria-current="page"` : ''}>${label}</a>`;
  const account = user
    ? html`<a class="btn ghost sm" href="${user.role === 'admin' ? '/admin' : '/portal'}">${user.role === 'admin' ? 'Admin' : 'My learning'}</a><form method="post" action="/logout"><button class="linkish">Log out</button></form>`
    : html`<a class="loginlink" href="/login">Log in</a><a class="btn sm" href="/enquire">Enquire now</a>`;
  return `<!DOCTYPE html>\n${html`<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#102a43"><title>${title ? `${title} | Business on Board` : 'Business on Board | Learn business by running one'}</title>
<meta name="description" content="${desc || 'Business on Board is an experiential business course by Prof. Mrityunjay Kumar Tiwary. Five modules, real decisions, one connected business.'}">
${side ? html`<meta name="robots" content="noindex">` : ''}
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="preload" href="/fonts/source-sans-3.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/styles.css?v=${version}"><script src="/app.js?v=${version}" defer></script></head>
<body class="${side ? 'app' : ''}"><a class="skip" href="#main">Skip to content</a>
${demo ? html`<div class="demo">Demo mode. People, teams, scores and testimonials shown here are sample data.</div>` : ''}
<header class="top"><div class="wrap bar">${logo()}<nav class="main" aria-label="Main">${NAV.map(link)}</nav><div class="acct">${account}</div>
<details class="menu"><summary aria-label="Menu"><i></i><i></i><i></i></summary><nav aria-label="Mobile">${NAV.map(link)}${user ? '' : html`<a href="/login">Log in</a>`}${user ? html`<form method="post" action="/logout"><button class="linkish">Log out</button></form>` : ''}</nav></details></div></header>
${msg && MESSAGES[msg] ? html`<div class="flash" role="status"><div class="wrap">${MESSAGES[msg]}</div></div>` : ''}
${side
    ? html`<div class="wrap shell"><nav class="side" aria-label="Section">${side.map(([to, label, n]) => html`<a href="${to}" ${path === to || (to !== '/admin' && to !== '/portal' && path.startsWith(`${to}/`)) ? html`aria-current="page"` : ''}>${label}${n ? html`<span class="count">${n}</span>` : ''}</a>`)}</nav><main id="main" class="${wide ? 'wide' : ''}">${body}</main></div>`
    : html`<main id="main">${body}</main>`}
<footer><div class="wrap foot"><div>${logo()}<p>Learn business by running one.</p></div>
<div><h2>Course</h2><a href="/modules">Modules</a><a href="/professor">Professor</a><a href="/pricing">Pricing</a></div>
<div><h2>Community</h2><a href="/standings">Standings</a><a href="/testimonials">Testimonials</a><a href="/login">Participant login</a></div>
<div><h2>Contact</h2><a href="/enquire">Send a request</a>${settings.contact_email ? html`<a href="mailto:${settings.contact_email}">${settings.contact_email}</a>` : ''}<a href="/privacy">Privacy</a></div></div>
<div class="wrap legal">© ${new Date().getFullYear()} Business on Board. An independently developed learning initiative.</div></footer></body></html>`}`;
}

/** Click-to-play YouTube player: nothing loads from YouTube except a thumbnail until someone presses play. */
export function video(link, title, cls = '') {
  const id = youtubeId(link);
  if (!id) return '';
  return html`<div class="video ${cls}"><a class="play" data-video="${id}" data-title="${title}" href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener" aria-label="Play video: ${title}"><img src="https://i.ytimg.com/vi/${id}/hqdefault.jpg" alt="" loading="lazy"><span class="tri" aria-hidden="true"></span></a></div>`;
}

export const team = (name, color) => (name ? html`<span class="team"><i class="dot c-${COLORS.includes(color) ? color : 'White'}"></i>${name}</span>` : html`<span class="muted">Not assigned</span>`);
export const pill = (label, kind = '') => html`<span class="pill ${kind}">${label}</span>`;
export const statusPill = (key, labels) => pill(labels[key] || key, { completed: 'good', in_progress: 'mid', active: 'mid', new: 'mid', approved: 'good' }[key] || '');
export const options = (obj, selected) => Object.entries(obj).map(([v, l]) => html`<option value="${v}" ${String(selected ?? '') === v ? html`selected` : ''}>${l?.name || l}</option>`);
export const empty = (title, text, action) => html`<div class="empty"><h3>${title}</h3><p>${text}</p>${action || ''}</div>`;
export const field = (label, control, hint) => html`<label class="field"><span>${label}</span>${control}${hint ? html`<small>${hint}</small>` : ''}</label>`;
export const ordinal = (n) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'}`;
