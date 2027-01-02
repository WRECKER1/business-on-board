import { html, fmtDate, youtubeId } from '../lib/html.js';
import { MODULES, PLANS, MODULE_STATUS, COURSE_STATUS, COHORT_STATUS, RESOURCE_KIND, NAME_DISPLAY, moduleById, num } from '../lib/content.js';
import { video, team, statusPill, empty, field, options, ordinal } from './layout.js';
import { standingsTable, teamTable } from './public.js';

export const SIDE = [['/portal', 'Overview'], ['/portal/resources', 'Resources'], ['/portal/team', 'My teams'], ['/portal/profile', 'Enrolment & profile']];

const moduleCards = (mine) => html`<div class="cards">${MODULES.map((m) => {
  const e = mine.find((x) => x.module_id === m.id);
  return html`<article class="mcard t${m.id} ${e ? '' : 'locked'}"><div class="tile">${num(m.id)}</div><div><h3>${m.title}</h3>${e ? statusPill(e.status, MODULE_STATUS) : html`<span class="muted">Not in your plan</span>`}</div>${e ? html`<a class="btn sm" href="/portal/resources/${m.id}">Open</a>` : ''}</article>`;
})}</div>`;

export const overview = ({ user, cohort, mine, news }) => {
  const done = mine.filter((e) => e.status === 'completed').length;
  return html`<h1>Welcome, ${user.name.split(' ')[0]}</h1>
<section class="panelbox"><div class="row between"><h2>Your progress</h2>${statusPill(user.course_status, COURSE_STATUS)}</div><p>${done} of ${mine.length} ${mine.length === 1 ? 'module' : 'modules'} completed</p><progress max="${Math.max(mine.length, 1)}" value="${done}" aria-label="Modules completed"></progress>
<dl class="details"><div><dt>Plan</dt><dd>${PLANS[user.plan]?.name || 'To be assigned'}</dd></div><div><dt>Cohort</dt><dd>${cohort?.name || 'To be assigned'}</dd></div><div><dt>Cohort dates</dt><dd>${cohort ? `${fmtDate(cohort.start_date)} to ${fmtDate(cohort.end_date)}` : 'To be announced'}</dd></div><div><dt>Enrolled on</dt><dd>${fmtDate(user.enrolled_at.slice(0, 10))}</dd></div></dl></section>
<h2>Your modules</h2>${moduleCards(mine)}
<h2>Announcements</h2>${news.length ? news.map((n) => html`<article class="news"><h3>${n.title}</h3><time>${fmtDate(n.created_at.slice(0, 10))}</time><p>${n.body}</p></article>`) : html`<p class="muted">Nothing new right now. Course updates will appear here.</p>`}`;
};

export const resources = ({ mine, settings: s }) => html`<h1>Resources</h1><p class="lead">Open a module for its rule video, materials and game standing.</p>${moduleCards(mine)}${mine.length < 5 ? html`<p>Want more modules? <a href="/enquire?plan=${mine.length < 3 ? 'intermediate' : 'advanced'}">Ask about upgrading</a>.</p>` : ''}
<h2>Introduction videos</h2><p>See how a game is set up and played before your first session.</p><div class="intro">${[1, 2, 3].map((i) => html`<div>${video(s[`video${i}`], s[`video${i}_title`])}<h3>${s[`video${i}_title`]}</h3></div>`)}</div>`;

export const locked = (m) => html`<h1>${m.title}</h1>${empty('This module is not in your plan', 'Send us a request if you would like to add it.', html`<a class="btn" href="/enquire?plan=advanced">Ask about upgrading</a>`)}`;

const resource = (r) => html`<article class="res">${youtubeId(r.url) ? video(r.url, r.title) : ''}<div><h3>${r.title}</h3><p class="muted">${RESOURCE_KIND[r.kind]}</p>${r.description ? html`<p>${r.description}</p>` : ''}${youtubeId(r.url) ? '' : html`<a class="btn ghost sm" href="${r.url}" target="_blank" rel="noopener">Open</a>`}</div></article>`;

export const moduleRoom = ({ m, e, items, players, teams, me }) => {
  const rules = items.filter((r) => r.kind === 'rule_video'), rest = items.filter((r) => r.kind !== 'rule_video');
  const mine = players.find((p) => p.id === me), myTeam = teams.find((t) => t.id === e.team_id);
  return html`<nav class="crumb" aria-label="Breadcrumb"><a href="/portal/resources">Resources</a> / Module ${num(m.id)}</nav><div class="row between"><h1>${m.title}</h1>${statusPill(e.status, MODULE_STATUS)}</div>
<h2>Rule video</h2>${rules.length ? rules.map(resource) : empty('Rule video coming soon', 'It will appear here as soon as it is published.')}
<h2>Game standing</h2>${players.length ? html`<dl class="details boxed"><div><dt>Your points</dt><dd>${e.points ?? 'Not scored'}</dd></div><div><dt>Your rank</dt><dd>${mine ? `${ordinal(mine.rank)} of ${players.length}` : 'Not ranked'}</dd></div><div><dt>Your team</dt><dd>${team(e.team, e.color)}</dd></div><div><dt>Team position</dt><dd>${myTeam ? `${ordinal(myTeam.rank)} of ${teams.length}` : 'Not ranked'}</dd></div></dl>
${teams.length ? html`<h3>Teams</h3>${teamTable(teams, e.team_id)}` : ''}<h3>Players</h3>${standingsTable(players, { me, showTeam: true })}` : empty('No results yet', 'The standing will appear here once scores are recorded.')}
${rest.length ? html`<h2>More resources</h2>${rest.map(resource)}` : ''}`;
};

export const teams = ({ cohort, rows }) => html`<h1>My teams</h1><p class="lead">${cohort ? html`You are in ${cohort.name}. Your team can change from module to module.` : 'You have not been placed in a cohort yet.'}</p>
${rows.length ? rows.map((r) => html`<section class="panelbox"><div class="row between"><h2>${num(r.module_id)} ${moduleById(r.module_id).title}</h2>${team(r.team, r.color)}</div>${r.team_id ? html`<p>Position: <b>${r.position ? ordinal(r.position) : 'Not decided yet'}</b></p><ul class="chips">${r.mates.map((n) => html`<li>${n}</li>`)}</ul>` : html`<p class="muted">Your team will show here once it is assigned.</p>`}</section>`) : empty('No modules yet', 'Your modules and teams will appear here after enrolment.')}`;

const passwordForm = (error) => html`<form class="card" method="post" action="/password">${error ? html`<p class="error" role="alert">${error}</p>` : ''}${field('Current password', html`<input type="password" name="current" required autocomplete="current-password">`)}${field('New password', html`<input type="password" name="next" required minlength="10" maxlength="200" autocomplete="new-password">`, 'At least 10 characters.')}${field('Repeat new password', html`<input type="password" name="again" required minlength="10" maxlength="200" autocomplete="new-password">`)}<button class="btn">Change password</button></form>`;

export const password = ({ error, forced }) => html`<section><div class="wrap auth"><div><h1>${forced ? 'Choose your own password' : 'Change your password'}</h1>${forced ? html`<p>You are using a temporary password. Set a new one to continue.</p>` : ''}${passwordForm(error)}</div></div></section>`;

export const profile = ({ user, cohort, mine }) => html`<h1>Enrolment &amp; profile</h1><section class="panelbox"><h2>Enrolment details</h2><dl class="details"><div><dt>Name</dt><dd>${user.name}</dd></div><div><dt>Email</dt><dd>${user.email}</dd></div><div><dt>Organisation</dt><dd>${user.organisation || 'Not provided'}</dd></div><div><dt>Plan</dt><dd>${PLANS[user.plan]?.name || 'To be assigned'}</dd></div><div><dt>Course status</dt><dd>${COURSE_STATUS[user.course_status]}</dd></div><div><dt>Enrolled on</dt><dd>${fmtDate(user.enrolled_at.slice(0, 10))}</dd></div><div><dt>Cohort</dt><dd>${cohort?.name || 'To be assigned'}</dd></div><div><dt>Cohort status</dt><dd>${cohort ? COHORT_STATUS[cohort.status] : 'To be assigned'}</dd></div></dl><h3>Modules</h3><ul class="chips">${mine.map((e) => html`<li>${moduleById(e.module_id).title}</li>`)}</ul></section>
<section class="panelbox"><h2>Name on public standings</h2><form class="inline" method="post" action="/portal/profile">${field('Show my name as', html`<select name="name_display">${options(NAME_DISPLAY, user.name_display)}</select>`)}<button class="btn">Save</button></form></section>
<section class="panelbox"><h2>Password</h2><a class="btn ghost" href="/password">Change password</a></section>`;
