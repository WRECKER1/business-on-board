import { html } from '../lib/html.js';
import { MODULES, PLANS, INCLUDED, FAQ, PRESS, PROFESSOR, COHORT_STATUS, num } from '../lib/content.js';
import { video, team, pill, statusPill, options, empty, field } from './layout.js';
import { publicName } from '../lib/db.js';

const SKILLS = [...new Set(MODULES.flatMap((m) => m.skills))];

const board = () => html`<ol class="board">${MODULES.map((m) => html`<li class="t${m.id}"><a href="/modules/${m.slug}"><span class="n">${num(m.id)}</span><h3>${m.title}</h3><p class="focus">${m.themes.join(' + ')}</p><p>${m.line}</p><span class="go">View module</span></a></li>`)}</ol>`;
const quoteCard = (t) => html`<figure class="quote"><blockquote>${t.quote}</blockquote>${video(t.video, `Testimonial from ${t.name}`)}<figcaption><b>${t.name}</b>${t.role ? html`<span>${t.role}</span>` : ''}</figcaption></figure>`;
const cta = () => html`<section class="cta"><div class="wrap"><div><h2>Ready to get on board?</h2><p>Tell us which modules interest you. We will reply by email with the details.</p></div><a class="btn light" href="/pricing">Pick your modules</a></div></section>`;
const ext = (url, label) => html`<a href="${url}" target="_blank" rel="noopener">${label}</a>`;
const press = () => html`<ul class="press">${PRESS.map((p) => html`<li><a href="${p.url}" target="_blank" rel="noopener"><b>${p.title}</b><span class="by"><img src="${p.logo}" alt="${p.name}" width="120" height="36" loading="lazy"><span class="read">Read article</span></span></a></li>`)}</ul>`;
const avatar = () => html`<div class="avatar" role="img" aria-label="Prof. Mrityunjay Kumar Tiwary">MT</div>`;

// A one-question taste of the course. Plain radio buttons, so it works without JavaScript.
const MOVES = [
  ['Buy the new machine', 'Output doubles. Sadly, orders don’t, and unsold stock now fills the warehouse. Who was talking to sales?'],
  ['Launch a big campaign', 'Orders pour in and the factory can’t keep up. Customers are waiting, and a rival has noticed.'],
  ['Keep the cash', 'You sleep well tonight. Then a rival takes your biggest customer. Was waiting the safe choice?'],
];
const firstMove = () => html`<fieldset class="move"><legend>Your first decision</legend><p>It’s your first morning in charge. You can afford one of these. What do you do?</p>
${MOVES.map(([t], i) => html`<input type="radio" name="move" id="move${i + 1}"><label for="move${i + 1}">${t}</label>`)}
<div class="outcomes" aria-live="polite">${MOVES.map(([, d]) => html`<p>${d} <b>Your move.</b></p>`)}</div></fieldset>`;

export const home = (s, quotes) => html`
<section class="hero"><div class="wrap"><div><h1>Don’t just study business. <em>Run one.</em></h1>
<p>Business on Board puts you in charge. Make decisions, manage trade-offs, negotiate with rivals and see how strategy, money and people really fit together.</p>
<div class="actions"><a class="btn light" href="/enquire">Enquire now</a><a class="btn line" href="/modules">Explore the modules</a></div>
<p class="by">Created by <a href="/professor">Prof. Mrityunjay Kumar Tiwary</a>, IIM Lucknow</p></div>
${firstMove()}</div></section>
<div class="wrap"><dl class="facts"><div><dt>5 modules</dt><dd>One connected business</dd></div><div><dt>Play in teams</dt><dd>Decide, compete and reflect together</dd></div><div><dt>Live standings</dt><dd>See how your cohort is performing</dd></div><div><dt>3 ways to join</dt><dd><a href="/pricing">Take one, three or all five</a></dd></div></dl></div>
<nav class="tabs" aria-label="On this page"><div class="wrap"><a href="#about">About</a><a href="#modules">Modules</a><a href="#professor">Professor</a><a href="#press">Press</a><a href="#testimonials">Testimonials</a><a href="#faq">FAQ</a></div></nav>
<section id="about"><div class="wrap split"><div><h2>Business is connected. Your learning should be too.</h2><p class="lead">Most courses teach marketing, finance, operations and people one at a time. Real decisions never arrive that neatly.</p>
<p>Here, you and your team run a business through game-based challenges. You commit resources, respond to rivals and live with the results. Then you step back and work out why it happened, so the lesson stays with you.</p></div>
<div class="panel"><h3>What you’ll learn</h3><ul class="ticks"><li>Think like an owner, not only a specialist</li><li>Decide well with limited resources and incomplete information</li><li>See the financial effect of everyday choices</li><li>Negotiate deals that hold up over time</li><li>Learn from outcomes and improve your next move</li></ul></div></div>
<div class="wrap"><h3>Skills you’ll practise</h3><ul class="chips">${SKILLS.map((k) => html`<li>${k}</li>`)}</ul></div></section>
<section id="modules" class="tint"><div class="wrap"><h2>Five modules, one journey</h2><p class="lead">Each module stands on its own. Together they give you the full picture of running a business.</p>${board()}</div></section>
<section><div class="wrap"><h2>How it works</h2><ol class="steps"><li><h3>Learn the rules</h3><p>Watch the rule video for your module so you arrive ready to play.</p></li><li><h3>Join your team</h3><p>You are placed in a cohort and a team. Agree on a plan together.</p></li><li><h3>Run the business</h3><p>Invest, trade, compete and adapt as the situation changes.</p></li><li><h3>Reflect and improve</h3><p>Check the standings, discuss what happened and take it into the next module.</p></li></ol></div></section>
<section id="professor" class="tint"><div class="wrap prof">${avatar()}<div><h2>Meet the professor</h2><h3>Prof. Mrityunjay Kumar Tiwary</h3><p class="muted">${PROFESSOR.role}</p><p>A finance scholar trained at IIM Bangalore, with experience in investment banking, Prof. Tiwary created a board-game elective at IIM Lucknow that was named its Most Unconventional Course. Business on Board grows from the same idea: make the decisions first, then connect them to the concepts.</p><ul class="chips"><li>IIM Bangalore</li><li>CFA</li><li>FRM</li><li>Investment banking experience</li></ul><p class="gap"><a class="more" href="/professor">Read his story</a></p></div></div></section>
<section id="press"><div class="wrap"><h2>In the press</h2><p class="lead">What others have written about learning business through board games.</p>${press()}</div></section>
${quotes.length ? html`<section id="testimonials" class="tint"><div class="wrap"><h2>What participants say</h2><div class="quotes">${quotes.map(quoteCard)}</div><a class="more" href="/testimonials">Read all testimonials</a></div></section>`
    : html`<section id="testimonials" class="tint"><div class="wrap"><h2>What participants say</h2><p class="lead">Testimonials from our cohorts will appear here soon.</p></div></section>`}
<section id="faq"><div class="wrap narrow"><h2>Frequently asked questions</h2>${FAQ.map(([q, a]) => html`<details class="faq"><summary>${q}</summary><p>${a}</p></details>`)}</div></section>${cta()}`;

const head = (h, p) => html`<section class="pagehead"><div class="wrap"><h1>${h}</h1><p>${p}</p></div></section>`;

export const modules = () => html`${head('Five modules. One connected business.', 'Start with the whole picture, sharpen the skills that matter, then bring it all back together.')}
<section><div class="wrap list">${MODULES.map((m) => html`<article class="mod t${m.id}"><div class="tile">${num(m.id)}</div><div><h2><a href="/modules/${m.slug}">${m.title}</a></h2><p class="focus">${m.themes.join(' + ')}</p><p>${m.summary}</p><p class="muted">Game: ${m.inside[1][1]}. Case: ${m.inside[2][1]}.</p></div><a class="btn ghost" href="/modules/${m.slug}">View module</a></article>`)}</div></section>${cta()}`;

export const moduleDetail = (m) => {
  const prev = MODULES[m.id - 2], next = MODULES[m.id];
  return html`<section class="pagehead t${m.id}"><div class="wrap"><nav class="crumb" aria-label="Breadcrumb"><a href="/modules">Modules</a> / Module ${num(m.id)}</nav><h1>${m.title}</h1><p class="focus">${m.themes.join(' + ')}</p><p>${m.line}</p><a class="btn light" href="/enquire?modules=${m.id}">Enquire about this module</a></div></section>
<section><div class="wrap split"><div><h2>About this module</h2><p class="lead">${m.summary}</p><h3>Questions you’ll face</h3><ul class="asks">${m.questions.map((q) => html`<li>${q}</li>`)}</ul></div>
<div class="panel"><h3>What you’ll practise</h3><ul class="ticks">${m.practise.map((q) => html`<li>${q}</li>`)}</ul><h3>Skills</h3><ul class="chips">${m.skills.map((q) => html`<li>${q}</li>`)}</ul></div></div></section>
<section class="tint"><div class="wrap"><h2>What’s inside</h2><p class="lead">Learn the rules, play the game, then work out why it went the way it did.</p><ul class="inside">${m.inside.map(([type, t, d]) => html`<li><span>${type}</span><div><h3>${t}</h3><p>${d}</p></div></li>`)}</ul></div></section>
<section><div class="wrap"><h2>With every module</h2><div class="three"><div><h3>Your team</h3><p>A place in a cohort team, with your teammates listed in your account.</p></div><div><h3>Game standing</h3><p>Your points, your team’s position and how the cohort compares.</p></div><div><h3>Your progress</h3><p>A clear view of what you have finished and what comes next.</p></div></div>
<nav class="pager" aria-label="More modules">${prev ? html`<a href="/modules/${prev.slug}">← ${prev.title}</a>` : html`<span></span>`}${next ? html`<a href="/modules/${next.slug}">${next.title} →</a>` : ''}</nav></div></section>`;
};

const rows = (list) => html`<ul class="rows">${list.map(([t, d, u]) => html`<li><b>${u ? ext(u, t) : t}</b><span>${d}</span></li>`)}</ul>`;
export const professor = () => html`${head('Meet the professor', 'The finance scholar who turned his classroom into a boardroom.')}
<section><div class="wrap prof">${avatar()}<div><h2>Prof. Mrityunjay Kumar Tiwary</h2><p class="muted">${PROFESSOR.role}</p>
<p class="lead">“Business is best understood when you experience the consequences of business decisions.”</p>
<p>Prof. Tiwary teaches finance and accounting at IIM Lucknow, where he joined the faculty in 2016. His research covers banking, financial markets and accounting, including how financial development shapes economic growth and how cryptocurrencies affect the wider system.</p>
<p>Before academia he worked with financial research firms and in investment banking at Kotak Mahindra. He completed his doctorate-level Fellow Programme in Finance at IIM Bangalore, and holds the CFA and FRM qualifications. Away from work, he follows sport and political science.</p>
<p>${ext(PROFESSOR.profile, 'IIM Lucknow profile')} &nbsp; ${ext(PROFESSOR.scholar, 'Google Scholar')}</p></div></div>
<div class="wrap"><dl class="facts flat">${PROFESSOR.highlights.map(([t, d]) => html`<div><dt>${t}</dt><dd>${d}</dd></div>`)}</dl></div></section>
<section class="tint"><div class="wrap split"><div><h2>From game night to classroom</h2>
<p>As a doctoral student in Bangalore, he preferred outdoor sport. Friends who loved board games kept inviting him along, and he was soon hooked. Talking through each game afterwards, he noticed that they were using the same ideas he was studying in management.</p>
<p>So he worked backwards. He spent a year and a half building a course around games, changing rules, running trials with volunteers, and turning games made for four or five people into team challenges for classes of 25 to 60.</p>
<p>The result was Business Simulation, a final-term elective at IIM Lucknow. Each group appoints a CEO, shares out roles and debates every move. It was named the campus’s Most Unconventional Course.</p></div>
<blockquote class="pull"><p>“Generally board games are made for fun, but here, the goal is to learn while having fun.”</p><cite>Prof. Tiwary, speaking to ${ext(PRESS[1].url, 'Careerindia')} in 2021</cite></blockquote></div></section>
<section><div class="wrap two cols"><div><h2>Career</h2><ol class="timeline">${PROFESSOR.career.map(([y, t, d]) => html`<li><time>${y}</time><b>${t}</b><span>${d}</span></li>`)}</ol></div><div><h2>Education</h2>${rows(PROFESSOR.education)}</div></div></section>
<section class="tint"><div class="wrap two cols"><div><h2>Selected research</h2>${rows(PROFESSOR.papers)}</div><div><h2>Areas of expertise</h2><h3>Teaches</h3><ul class="chips">${PROFESSOR.teaches.map((x) => html`<li>${x}</li>`)}</ul><h3 class="gap">Researches</h3><ul class="chips">${PROFESSOR.research.map((x) => html`<li>${x}</li>`)}</ul></div></div></section>
<section><div class="wrap"><h2>In the press</h2>${press()}</div></section>${cta()}`;

const many = (n) => (n === MODULES.length ? `All ${n}` : `${n} ${n === 1 ? 'module' : 'modules'}`);
// Step 1 sets how many modules, step 2 which ones. public/app.js keeps the two in step; the server checks them again.
const picker = (plan, chosen = []) => html`<div class="picker" data-picker>
<fieldset><legend><i>1</i>How many modules do you want?</legend><div class="seg">${Object.entries(PLANS).map(([k, p]) => html`<label><input type="radio" name="plan" value="${k}" data-count="${p.count}" data-name="${p.name}" data-tag="${p.tag}" required ${plan === k ? html`checked` : ''}><span><b>${many(p.count)}</b>${p.name}</span></label>`)}</div></fieldset>
<fieldset><legend><i>2</i><span data-step>Pick your modules</span></legend><div class="picks">${MODULES.map((m) => html`<label class="t${m.id}"><input type="checkbox" name="modules" value="${m.id}" data-title="${m.title}" ${chosen.includes(m.id) ? html`checked` : ''}><span class="pick"><span class="n">${num(m.id)}</span><span class="tick" aria-hidden="true"></span><b>${m.title}</b><span>${m.themes.join(' + ')}</span></span></label>`)}</div></fieldset></div>`;

export const pricing = () => html`${head('Build your own course', 'Take one module, three or all five. Pick the ones you want and we will email you the fee and cohort details personally.')}
<section><div class="wrap"><form class="build" method="get" action="/enquire">${picker('intermediate')}
<div class="sum"><div aria-live="polite"><h2 data-plan-name>Your plan</h2><p data-picked>Choose your modules, then send us a request.</p></div><button class="btn">Request details</button></div></form>
<div class="included"><h2>Every plan includes</h2><ul class="ticks">${INCLUDED.map((x) => html`<li>${x}</li>`)}</ul><p>Not sure which to pick? <a href="/modules">See what’s inside each module</a></p></div></div></section>
<section class="tint"><div class="wrap"><h2>How enrolment works</h2><ol class="steps three"><li><h3>Send a request</h3><p>Pick your modules above and share your contact details.</p></li><li><h3>Hear from us by email</h3><p>We reply to you individually with the fee and upcoming cohort details.</p></li><li><h3>Get your login</h3><p>Your credentials arrive by email, and your resources are ready inside.</p></li></ol></div></section>`;

export const enquire = ({ v = {}, error, contact }) => html`<section><div class="wrap split form"><div><h1>Send a request</h1><p class="lead">Share a few details. We will reply by email with the fee, cohort dates and next steps.</p><ul class="ticks"><li>No payment is taken on this website</li><li>Your details are used only to answer your request</li><li>Your login is created by our team and sent by email</li></ul>${contact ? html`<p>Prefer your own email app? Write to <a href="mailto:${contact}?subject=Business%20on%20Board%20enquiry">${contact}</a>.</p>` : ''}</div>
<form class="card" method="post" action="/enquire">${error ? html`<p class="error" role="alert">${error}</p>` : ''}
${field('Full name', html`<input name="name" required maxlength="100" autocomplete="name" value="${v.name}">`)}
${field('Email', html`<input name="email" type="email" required maxlength="200" autocomplete="email" value="${v.email}">`, 'We send the fee and your login here.')}
${field('College or organisation (optional)', html`<input name="organisation" maxlength="150" autocomplete="organization" value="${v.organisation}">`)}
${picker(v.plan, v.modules)}
${field('Any questions (optional)', html`<textarea name="message" rows="4" maxlength="2000">${v.message}</textarea>`)}
<div class="hp" aria-hidden="true"><label>Website<input name="website" tabindex="-1" autocomplete="off"></label></div>
<button class="btn">Send request</button><p class="fine">By sending this you agree to our <a href="/privacy">privacy notice</a>.</p></form></div></section>`;

export const thanks = () => html`<section><div class="wrap narrow center"><h1>Your request is in</h1><p class="lead">Thank you. We will reply by email with the fee and cohort details, followed by your login once you are enrolled.</p><a class="btn" href="/modules">Explore the modules</a></div></section>`;

export const login = ({ email, error, next }) => html`<section><div class="wrap auth"><form class="card" method="post" action="/login"><h1>Log in</h1><p class="muted">Use the credentials we sent you by email.</p>${error ? html`<p class="error" role="alert">${error}</p>` : ''}<input type="hidden" name="next" value="${next}">
${field('Email', html`<input name="email" type="email" required autocomplete="username" value="${email}">`)}${field('Password', html`<input name="password" type="password" required autocomplete="current-password">`)}<button class="btn">Log in</button>
<p class="fine">Forgotten your password? Contact the course team and we will send you a new one.</p><p class="fine">Not enrolled yet? <a href="/enquire">Send a request</a></p></form></div></section>`;

export const standingsTable = (rows, { me, showTeam, real } = {}) => html`<div class="scroll"><table><thead><tr><th class="num">Rank</th><th>Player</th>${showTeam ? html`<th>Team</th>` : html`<th class="num">Modules scored</th>`}<th class="num">Points</th></tr></thead><tbody>${rows.map((r) => html`<tr class="${r.id === me ? 'me' : ''}"><td class="num"><span class="rank r${r.rank}">${r.rank}</span></td><td>${real ? r.name : publicName(r)}${r.id === me ? html` ${pill('You', 'mid')}` : ''}</td>${showTeam ? html`<td>${team(r.team, r.color)}</td>` : html`<td class="num">${r.played}</td>`}<td class="num"><b>${r.points}</b></td></tr>`)}</tbody></table></div>`;
export const teamTable = (rows, mine) => html`<div class="scroll"><table><thead><tr><th class="num">Position</th><th>Team</th><th class="num">Average points</th></tr></thead><tbody>${rows.map((r) => html`<tr class="${r.id === mine ? 'me' : ''}"><td class="num"><span class="rank r${r.rank}">${r.rank}</span></td><td>${team(r.team, r.color)}</td><td class="num"><b>${r.points}</b></td></tr>`)}</tbody></table></div>`;

export const standings = ({ cohorts, cohort, mod, players, teams }) => html`${head('Cohort standings', 'Follow the players and teams in every cohort.')}
<section><div class="wrap">${!cohort ? empty('No standings yet', 'Standings will appear here once a cohort begins play.', html`<a class="btn" href="/modules">Explore the modules</a>`) : html`
<form class="filters" method="get">${field('Cohort', html`<select name="cohort" data-autosubmit>${cohorts.map((c) => html`<option value="${c.id}" ${c.id === cohort.id ? html`selected` : ''}>${c.name}</option>`)}</select>`)}${field('View', html`<select name="module" data-autosubmit><option value="">Overall</option>${MODULES.map((m) => html`<option value="${m.id}" ${mod?.id === m.id ? html`selected` : ''}>${num(m.id)} ${m.title}</option>`)}</select>`)}<button class="btn ghost">Show</button></form>
<div class="row"><h2>${cohort.name}</h2>${statusPill(cohort.status, COHORT_STATUS)}</div>
${players.length ? html`<div class="${mod ? 'split wideleft' : ''}"><div><h3>${mod ? 'Player standings' : 'Overall player standings'}</h3>${standingsTable(players, { showTeam: Boolean(mod) })}</div>${mod && teams.length ? html`<div><h3>Team standings</h3>${teamTable(teams)}</div>` : ''}</div><p class="fine">${mod ? 'Team position uses the average points of its members.' : 'Overall points are added across modules, so players taking more modules can score higher. Choose a module for a like-for-like comparison.'}</p>` : empty('No results recorded yet', 'Scores will show here after play is complete.')}`}</div></section>`;

export const testimonials = (rows) => html`${head('What participants say', 'Stories from people who have taken their seat at the table.')}
<section><div class="wrap">${rows.length ? html`<div class="quotes">${rows.map(quoteCard)}</div>` : empty('Stories are on their way', 'We will share words from our participants here soon.', html`<a class="btn" href="/modules">Explore the modules</a>`)}</div></section>${cta()}`;

export const privacy = (s) => html`${head('Privacy notice', 'What we collect, why, and the choices you have.')}<section><div class="wrap narrow prose">
<h2>What we collect</h2><p>When you send a request, we store your name, email, organisation and message. If you enrol, we also store your plan, modules, cohort, team, points and progress.</p>
<h2>How we use it</h2><p>We use it to answer your request, run the course and show standings. We do not sell your information.</p>
<h2>Public standings</h2><p>Cohort standings are visible to everyone. By default we show your first name and last initial. You can choose your full name or hide your name at any time from your profile.</p>
<h2>Cookies and videos</h2><p>We use one cookie to keep you logged in. Videos inside participant accounts come from YouTube. Their thumbnails load from YouTube, and pressing play loads YouTube’s player, which follows YouTube’s own privacy terms.</p>
<h2>Your choices</h2><p>To see, correct or delete your information, ${s.contact_email ? html`write to <a href="mailto:${s.contact_email}">${s.contact_email}</a>` : html`<a href="/enquire">contact the course team</a>`}.</p></div></section>`;

export const message = (h, p, to = '/', label = 'Back to home') => html`<section><div class="wrap narrow center"><h1>${h}</h1><p class="lead">${p}</p><a class="btn" href="${to}">${label}</a></div></section>`;
