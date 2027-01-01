import express from 'express';
import { fileURLToPath } from 'node:url';
import { youtubeId } from './lib/html.js';
import { MODULES, PLANS, COLORS, MODULE_STATUS, COHORT_STATUS, COURSE_STATUS, RESOURCE_KIND, NAME_DISPLAY, moduleById, num } from './lib/content.js';
import { playerStandings, teamStandings } from './lib/db.js';
import { hashPassword, verifyPassword, tempPassword, startSession, endSession, loadUser, sameOrigin, limiter } from './lib/auth.js';
import { sendMail, mailEnabled } from './lib/mail.js';
import { page } from './views/layout.js';
import * as pub from './views/public.js';
import * as portal from './views/portal.js';
import * as adm from './views/admin.js';

const str = (v, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const isEmail = (v) => /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]+$/.test(v);
const pick = (v, obj, def) => (typeof v === 'string' && Object.hasOwn(obj, v) ? v : def);
const int = (v) => (typeof v === 'string' && /^\d{1,9}$/.test(v) ? Number(v) : null);
const day = (v) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);
const clash = (e) => /UNIQUE/.test(e.message);

export function createApp(db, { demo = false, trustProxy = false, siteUrl = '' } = {}) {
  const app = express();
  app.disable('x-powered-by');
  if (trustProxy) app.set('trust proxy', Number(trustProxy) || 1);
  app.use((req, res, next) => {
    res.set({
      'Content-Security-Policy': "default-src 'self'; img-src 'self' https://i.ytimg.com; frame-src https://www.youtube-nocookie.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
      'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'X-Frame-Options': 'DENY',
      ...(req.secure ? { 'Strict-Transport-Security': 'max-age=31536000' } : {}),
    });
    next();
  });
  app.get('/healthz', (_req, res) => res.send('ok'));
  app.use(express.static(fileURLToPath(new URL('./public', import.meta.url)), { maxAge: '1h' }));
  app.use(express.urlencoded({ extended: false, limit: '200kb', parameterLimit: 5000 }), sameOrigin, loadUser(db));
  app.use((req, res, next) => {
    req.body ??= {};
    res.show = (opts) => {
      if (req.user) res.set('Cache-Control', 'no-store');
      res.send(page({ user: req.user, path: req.originalUrl.split('?')[0].replace(/(.)\/$/, '$1'), settings: db.settings(), demo, msg: req.query.m }, opts));
    };
    next();
  });
  const notFound = (res) => res.status(404).show({ title: 'Page not found', body: pub.message('We can’t find that page', 'The link may be old or mistyped.') });

  /* ---------- Public ---------- */
  app.get('/', (_q, res) => res.show({ body: pub.home(db.settings(), db.all('SELECT * FROM testimonials WHERE published = 1 ORDER BY id DESC LIMIT 3')) }));
  app.get('/modules', (_q, res) => res.show({ title: 'Modules', body: pub.modules() }));
  app.get('/modules/:slug', (req, res) => {
    const m = MODULES.find((x) => x.slug === req.params.slug);
    return m ? res.show({ title: m.title, desc: m.summary, body: pub.moduleDetail(m) }) : notFound(res);
  });
  app.get('/professor', (_q, res) => res.show({ title: 'Prof. Mrityunjay Kumar Tiwary', body: pub.professor() }));
  app.get('/pricing', (_q, res) => res.show({ title: 'Pricing', body: pub.pricing() }));
  app.get('/privacy', (_q, res) => res.show({ title: 'Privacy notice', body: pub.privacy(db.settings()) }));
  app.get('/testimonials', (_q, res) => res.show({ title: 'Testimonials', body: pub.testimonials(db.all('SELECT * FROM testimonials WHERE published = 1 ORDER BY id DESC')) }));
  app.get('/standings', (req, res) => {
    const cohorts = db.all("SELECT * FROM cohorts WHERE standings_public = 1 ORDER BY CASE status WHEN 'active' THEN 0 WHEN 'completed' THEN 1 ELSE 2 END, start_date DESC, id DESC");
    const cohort = cohorts.find((c) => c.id === int(req.query.cohort)) || cohorts[0];
    const mod = moduleById(int(req.query.module));
    res.show({ title: 'Cohort standings', body: pub.standings({ cohorts, cohort, mod, players: cohort ? playerStandings(db, cohort.id, mod?.id) : [], teams: cohort && mod ? teamStandings(db, cohort.id, mod.id) : [] }) });
  });

  const contact = () => db.settings().contact_email;
  app.get('/enquire', (req, res) => {
    const m = moduleById(int(req.query.module));
    res.show({ title: 'Send a request', body: pub.enquire({ contact: contact(), v: { plan: pick(req.query.plan, PLANS, 'base'), message: m ? `I am interested in Module ${num(m.id)}: ${m.title}.` : '', name: req.user?.name, email: req.user?.email, organisation: req.user?.organisation } }) });
  });
  const enquiries = limiter(5, 60);
  app.post('/enquire', async (req, res) => {
    if (req.body.website) return res.redirect(303, '/enquire/sent'); // spam trap
    const v = { name: str(req.body.name, 100).replace(/[\r\n]+/g, ' '), email: str(req.body.email), organisation: str(req.body.organisation, 150), plan: pick(req.body.plan, PLANS, null), message: str(req.body.message, 2000) };
    const fail = (code, error) => res.status(code).show({ title: 'Send a request', body: pub.enquire({ v, error, contact: contact() }) });
    if (!v.name || !isEmail(v.email) || !v.plan) return fail(400, 'Please enter your name, a valid email address and a plan.');
    if (enquiries.blocked(req.ip)) return fail(429, 'You have sent several requests recently. Please try again in an hour.');
    enquiries.hit(req.ip);
    const { lastInsertRowid: id } = db.run('INSERT INTO requests (name, email, organisation, plan, message) VALUES (?, ?, ?, ?, ?)', v.name, v.email, v.organisation, v.plan, v.message);
    res.redirect(303, '/enquire/sent');
    await sendMail({ to: contact(), replyTo: v.email, subject: `New request: ${v.name}, ${PLANS[v.plan].name} plan`, text: `Name: ${v.name}\nEmail: ${v.email}\nOrganisation: ${v.organisation || '-'}\nPlan: ${PLANS[v.plan].name}\n\n${v.message}\n\nReview: ${base(req)}/admin/requests/${id}` });
  });
  app.get('/enquire/sent', (_q, res) => res.show({ title: 'Request sent', body: pub.thanks() }));

  /* ---------- Login ---------- */
  const base = (req) => siteUrl.replace(/\/$/, '') || `${req.protocol}://${req.get('host')}`;
  const home = (u) => (u.role === 'admin' ? '/admin' : '/portal');
  const safeNext = (v) => (/^\/(admin|portal)(\/[\w/-]*)?$/.test(v || '') ? v : '');
  const attempts = limiter(8, 15), ipAttempts = limiter(60, 15);
  app.get('/login', (req, res) => (req.user ? res.redirect(home(req.user)) : res.show({ title: 'Log in', body: pub.login({ next: safeNext(req.query.next) }) })));
  app.post('/login', async (req, res) => {
    const email = str(req.body.email).toLowerCase(), key = `${req.ip}|${email}`, next = safeNext(req.body.next);
    const fail = (code, error) => res.status(code).show({ title: 'Log in', body: pub.login({ email, error, next }) });
    if (attempts.blocked(key) || ipAttempts.blocked(req.ip)) return fail(429, 'Too many attempts. Please wait 15 minutes and try again.');
    attempts.hit(key); ipAttempts.hit(req.ip);
    const u = db.get('SELECT * FROM users WHERE email = ? AND active = 1', email);
    const ok = await verifyPassword(typeof req.body.password === 'string' ? req.body.password.slice(0, 200) : '', u?.pw_hash);
    if (!ok) return fail(401, 'That email and password do not match.');
    attempts.clear(key);
    startSession(db, req, res, u.id);
    return res.redirect(303, next && next.startsWith(home(u)) ? next : home(u));
  });
  app.post('/logout', (req, res) => { endSession(db, req, res); res.redirect(303, '/?m=out'); });

  const need = (role) => (req, res, next) => {
    if (!req.user) return res.redirect(303, `/login?next=${encodeURIComponent(req.method === 'GET' ? req.baseUrl + req.path.replace(/\/$/, '') : '')}`);
    if (req.user.must_change_pw) return res.redirect(303, '/password');
    return !role || req.user.role === role ? next() : res.redirect(303, home(req.user));
  };
  app.get('/password', (req, res) => (req.user ? res.show({ title: 'Change password', body: portal.password({ forced: req.user.must_change_pw }) }) : res.redirect('/login')));
  app.post('/password', async (req, res) => {
    if (!req.user) return res.redirect(303, '/login');
    const { current = '', next = '', again = '' } = req.body, key = `pw|${req.user.id}`;
    const fail = (error, code = 400) => res.status(code).show({ title: 'Change password', body: portal.password({ error, forced: req.user.must_change_pw }) });
    if (attempts.blocked(key)) return fail('Too many attempts. Please wait 15 minutes and try again.', 429);
    if (String(next).length < 10 || String(next).length > 200) return fail('Use at least 10 characters.');
    if (next !== again) return fail('The new passwords do not match.');
    if (next === current) return fail('Choose a password different from the current one.');
    attempts.hit(key);
    if (!(await verifyPassword(String(current), req.user.pw_hash))) return fail('The current password is not correct.');
    attempts.clear(key);
    db.run('UPDATE users SET pw_hash = ?, must_change_pw = 0 WHERE id = ?', await hashPassword(next), req.user.id);
    db.run('DELETE FROM sessions WHERE user_id = ?', req.user.id); // log out other devices
    startSession(db, req, res, req.user.id);
    return res.redirect(303, `${home(req.user)}?m=pw`);
  });

  /* ---------- Participant portal ---------- */
  const P = express.Router();
  app.use('/portal', need('participant'), P);
  const mineOf = (id) => db.all('SELECT e.*, t.name AS team, t.color FROM enrolments e LEFT JOIN teams t ON t.id = e.team_id WHERE e.user_id = ? ORDER BY e.module_id', id);
  const cohortOf = (u) => (u.cohort_id ? db.get('SELECT * FROM cohorts WHERE id = ?', u.cohort_id) : null);
  const show = (res, title, body) => res.show({ title, side: portal.SIDE, body });
  P.get('/', (req, res) => show(res, 'My learning', portal.overview({ user: req.user, cohort: cohortOf(req.user), mine: mineOf(req.user.id), news: db.all('SELECT * FROM announcements WHERE cohort_id IS NULL OR cohort_id = ? ORDER BY id DESC LIMIT 10', req.user.cohort_id) })));
  P.get('/resources', (req, res) => show(res, 'Resources', portal.resources({ mine: mineOf(req.user.id) })));
  P.get('/resources/:id', (req, res) => {
    const m = moduleById(int(req.params.id));
    if (!m) return notFound(res);
    const e = mineOf(req.user.id).find((x) => x.module_id === m.id);
    if (!e) return show(res.status(403), m.title, portal.locked(m));
    const c = req.user.cohort_id;
    return show(res, m.title, portal.moduleRoom({ m, e, me: req.user.id, players: c ? playerStandings(db, c, m.id) : [], teams: c ? teamStandings(db, c, m.id) : [], items: db.all('SELECT * FROM resources WHERE module_id = ? AND published = 1 AND (cohort_id IS NULL OR cohort_id = ?) ORDER BY id', m.id, c) }));
  });
  P.get('/team', (req, res) => {
    const rows = mineOf(req.user.id).map((e) => ({
      ...e, mates: e.team_id ? db.all('SELECT u.name FROM enrolments e JOIN users u ON u.id = e.user_id WHERE e.team_id = ? AND e.module_id = ? AND u.active = 1 ORDER BY u.name', e.team_id, e.module_id).map((r) => r.name) : [],
      position: e.team_id && teamStandings(db, req.user.cohort_id, e.module_id).find((t) => t.id === e.team_id)?.rank,
    }));
    show(res, 'My teams', portal.teams({ cohort: cohortOf(req.user), rows }));
  });
  P.get('/profile', (req, res) => show(res, 'Enrolment & profile', portal.profile({ user: req.user, cohort: cohortOf(req.user), mine: mineOf(req.user.id) })));
  P.post('/profile', (req, res) => { db.run('UPDATE users SET name_display = ? WHERE id = ?', pick(req.body.name_display, NAME_DISPLAY, 'initial'), req.user.id); res.redirect(303, '/portal/profile?m=saved'); });

  /* ---------- Admin ---------- */
  const A = express.Router();
  app.use('/admin', need('admin'), A);
  const admin = (res, title, body, code = 200) => res.status(code).show({ title: `${title} (admin)`, side: adm.side(db.get("SELECT COUNT(*) AS n FROM requests WHERE status = 'new'").n), body });
  const cohorts = () => db.all('SELECT * FROM cohorts ORDER BY id DESC');
  const validCohort = (v) => db.get('SELECT id FROM cohorts WHERE id = ?', int(v))?.id ?? null;

  const readEnrolment = (b) => {
    const plan = pick(b.plan, PLANS, 'base');
    const modules = [...new Set([b.modules ?? []].flat().map(Number))].filter(moduleById);
    return { plan, modules, cohort_id: validCohort(b.cohort_id), error: modules.length === PLANS[plan].count ? null : `Choose exactly ${PLANS[plan].count} ${PLANS[plan].count === 1 ? 'module' : 'modules'} for the ${PLANS[plan].name} plan.` };
  };
  const credText = (req, u, pw, isReset) => `Dear ${u.name},\n\n${isReset ? 'Your Business on Board password has been reset.' : 'Welcome to Business on Board. Your account is ready.'}\n\nLog in: ${base(req)}/login\nEmail: ${u.email}\nTemporary password: ${pw}\n\nYou will be asked to choose your own password when you first log in.\n\nRegards,\nBusiness on Board`;
  const deliver = async (req, res, u, pw, isReset) => {
    const text = credText(req, u, pw, isReset);
    admin(res, 'Login ready', adm.credentials({ u, text, sent: await sendMail({ to: u.email, subject: 'Your Business on Board login', text, replyTo: contact() || undefined }) }));
  };
  const createParticipant = (v, hash, requestId) => db.tx(() => {
    const id = Number(db.run('INSERT INTO users (name, email, organisation, pw_hash, plan, cohort_id) VALUES (?, ?, ?, ?, ?, ?)', v.name, v.email.toLowerCase(), v.organisation, hash, v.plan, v.cohort_id).lastInsertRowid);
    for (const m of v.modules) db.run('INSERT INTO enrolments (user_id, module_id) VALUES (?, ?)', id, m);
    if (requestId) db.run("UPDATE requests SET status = 'approved' WHERE id = ?", requestId);
    return id;
  });

  A.get('/', (_q, res) => admin(res, 'Dashboard', adm.dashboard({
    mail: mailEnabled, contact: contact(), requests: db.all('SELECT * FROM requests ORDER BY id DESC LIMIT 5'),
    c: db.get("SELECT (SELECT COUNT(*) FROM requests WHERE status='new') AS requests, (SELECT COUNT(*) FROM users WHERE role='participant') AS people, (SELECT COUNT(*) FROM cohorts) AS cohorts, (SELECT COUNT(*) FROM users WHERE role='participant' AND course_status='completed') AS done"),
  })));

  A.get('/requests', (_q, res) => admin(res, 'Requests', adm.requests(db.all('SELECT * FROM requests ORDER BY id DESC'))));
  A.param('id', (req, res, next, v) => { req.id = int(v); next(); });
  const loadReq = (req, res, next) => ((req.item = db.get('SELECT * FROM requests WHERE id = ?', req.id)) ? next() : notFound(res));
  const reqPage = (res, r, extra = {}, code = 200) => admin(res, r.name, adm.request({ r, cohorts: cohorts(), account: db.get("SELECT id FROM users WHERE email = ? AND role = 'participant'", r.email), ...extra }), code);
  A.get('/requests/:id', loadReq, (req, res) => reqPage(res, req.item));
  A.post('/requests/:id/approve', loadReq, async (req, res) => {
    const v = { ...readEnrolment(req.body), name: req.item.name, email: req.item.email, organisation: req.item.organisation };
    if (v.error) return reqPage(res, req.item, { error: v.error, v }, 400);
    const pw = tempPassword();
    try { const id = createParticipant(v, await hashPassword(pw), req.item.id); return await deliver(req, res, { ...v, id }, pw); } catch (e) {
      if (clash(e)) return reqPage(res, req.item, { error: 'An account with this email already exists.' }, 400);
      throw e;
    }
  });
  A.post('/requests/:id/quoted', loadReq, (req, res) => { db.run("UPDATE requests SET status = 'quoted' WHERE id = ?", req.id); res.redirect(303, `/admin/requests/${req.id}?m=quoted`); });
  A.post('/requests/:id/decline', loadReq, (req, res) => { db.run("UPDATE requests SET status = 'declined' WHERE id = ?", req.id); res.redirect(303, '/admin/requests?m=declined'); });
  A.post('/requests/:id/delete', loadReq, (req, res) => { db.run('DELETE FROM requests WHERE id = ?', req.id); res.redirect(303, '/admin/requests?m=deleted'); });

  A.get('/participants', (req, res) => {
    const q = { q: str(req.query.q, 100), cohort: int(req.query.cohort), status: pick(req.query.status, COURSE_STATUS, '') };
    const rows = db.all(`SELECT u.*, c.name AS cohort, (SELECT COUNT(*) FROM enrolments WHERE user_id = u.id) AS total, (SELECT COUNT(*) FROM enrolments WHERE user_id = u.id AND status = 'completed') AS done
      FROM users u LEFT JOIN cohorts c ON c.id = u.cohort_id WHERE u.role = 'participant' AND (instr(lower(u.name), lower(?)) > 0 OR instr(lower(u.email), lower(?)) > 0)
      AND (? IS NULL OR u.cohort_id = ?) AND (? = '' OR u.course_status = ?) ORDER BY u.id DESC`, q.q, q.q, q.cohort, q.cohort, q.status, q.status);
    admin(res, 'Participants', adm.participants({ rows, cohorts: cohorts(), q }));
  });
  A.get('/participants/new', (_q, res) => admin(res, 'Add participant', adm.newParticipant({ cohorts: cohorts() })));
  A.post('/participants/new', async (req, res) => {
    const v = { ...readEnrolment(req.body), name: str(req.body.name, 100), email: str(req.body.email), organisation: str(req.body.organisation, 150) };
    const fail = (error) => admin(res, 'Add participant', adm.newParticipant({ cohorts: cohorts(), v, error }), 400);
    if (!v.name || !isEmail(v.email)) return fail('Enter a name and a valid email address.');
    if (v.error) return fail(v.error);
    const pw = tempPassword();
    try { const id = createParticipant(v, await hashPassword(pw)); return await deliver(req, res, { ...v, id }, pw); } catch (e) { if (clash(e)) return fail('An account with this email already exists.'); throw e; }
  });
  const loadUserItem = (req, res, next) => ((req.item = db.get("SELECT * FROM users WHERE id = ? AND role = 'participant'", req.id)) ? next() : notFound(res));
  const teamsOf = (c) => (c ? db.all('SELECT * FROM teams WHERE cohort_id = ? ORDER BY id', c) : []);
  const userPage = (res, u, error, code = 200) => admin(res, u.name, adm.participant({ u, error, cohorts: cohorts(), mine: mineOf(u.id), teams: teamsOf(u.cohort_id) }), code);
  A.get('/participants/:id', loadUserItem, (req, res) => userPage(res, req.item));
  A.post('/participants/:id', loadUserItem, (req, res) => {
    const v = readEnrolment(req.body), b = req.body, name = str(b.name, 100), email = str(b.email).toLowerCase(), id = req.id;
    if (v.error) return userPage(res, req.item, v.error, 400);
    if (!name || !isEmail(email)) return userPage(res, req.item, 'Enter a name and a valid email address.', 400);
    try {
      db.tx(() => {
        db.run('UPDATE users SET name=?, email=?, organisation=?, plan=?, cohort_id=?, course_status=?, name_display=?, active=? WHERE id=?', name, email, str(b.organisation, 150), v.plan, v.cohort_id, pick(b.course_status, COURSE_STATUS, 'enrolled'), pick(b.name_display, NAME_DISPLAY, 'initial'), b.active ? 1 : 0, id);
        for (const m of MODULES) {
          if (v.modules.includes(m.id)) db.run('INSERT OR IGNORE INTO enrolments (user_id, module_id) VALUES (?, ?)', id, m.id);
          else db.run('DELETE FROM enrolments WHERE user_id = ? AND module_id = ?', id, m.id);
        }
        if (v.cohort_id !== req.item.cohort_id) db.run('UPDATE enrolments SET team_id = NULL WHERE user_id = ?', id);
        if (!b.active) db.run('DELETE FROM sessions WHERE user_id = ?', id);
      });
    } catch (e) { if (clash(e)) return userPage(res, req.item, 'Another account uses this email.', 400); throw e; }
    return res.redirect(303, `/admin/participants/${id}?m=saved`);
  });
  /** Saves team, status and points for one person in one module. Ignores teams from other cohorts. */
  const saveScore = (b, key, userId, moduleId, teams) => {
    if (!(`${key}_status` in b)) return;
    const t = int(b[`${key}_team`]), raw = str(b[`${key}_points`], 20), p = Number(raw);
    db.run('UPDATE enrolments SET team_id = ?, status = ?, points = ? WHERE user_id = ? AND module_id = ?', teams.some((x) => x.id === t) ? t : null, pick(b[`${key}_status`], MODULE_STATUS, 'not_started'), raw !== '' && Number.isFinite(p) ? p : null, userId, moduleId);
  };
  A.post('/participants/:id/progress', loadUserItem, (req, res) => {
    const teams = teamsOf(req.item.cohort_id);
    db.tx(() => MODULES.forEach((m) => saveScore(req.body, `m${m.id}`, req.id, m.id, teams)));
    res.redirect(303, `/admin/participants/${req.id}?m=saved`);
  });
  A.post('/participants/:id/reset', loadUserItem, async (req, res) => {
    const pw = tempPassword(), hash = await hashPassword(pw);
    db.run('UPDATE users SET pw_hash = ?, must_change_pw = 1 WHERE id = ?', hash, req.id);
    db.run('DELETE FROM sessions WHERE user_id = ?', req.id);
    await deliver(req, res, req.item, pw, true);
  });
  A.post('/participants/:id/delete', loadUserItem, (req, res) => { db.run('DELETE FROM users WHERE id = ?', req.id); res.redirect(303, '/admin/participants?m=deleted'); });

  const cohortRows = () => db.all("SELECT c.*, (SELECT COUNT(*) FROM users WHERE cohort_id = c.id AND role = 'participant') AS people FROM cohorts c ORDER BY c.id DESC");
  const readCohort = (b) => [str(b.name, 100), day(b.start_date), day(b.end_date), pick(b.status, COHORT_STATUS, 'upcoming'), b.standings_public ? 1 : 0];
  A.get('/cohorts', (_q, res) => admin(res, 'Cohorts', adm.cohorts({ rows: cohortRows() })));
  A.post('/cohorts', (req, res) => {
    const c = readCohort(req.body), fail = (error) => admin(res, 'Cohorts', adm.cohorts({ rows: cohortRows(), error }), 400);
    if (!c[0]) return fail('Enter a cohort name.');
    try {
      const id = db.tx(() => {
        const n = Number(db.run('INSERT INTO cohorts (name, start_date, end_date, status, standings_public) VALUES (?, ?, ?, ?, ?)', ...c).lastInsertRowid);
        for (const x of COLORS.slice(0, 4)) db.run('INSERT INTO teams (cohort_id, name, color) VALUES (?, ?, ?)', n, `${x} Team`, x);
        return n;
      });
      return res.redirect(303, `/admin/cohorts/${id}?m=created`);
    } catch (e) { if (clash(e)) return fail('A cohort with this name already exists.'); throw e; }
  });
  const loadCohort = (req, res, next) => ((req.item = db.get('SELECT * FROM cohorts WHERE id = ?', req.id)) ? next() : notFound(res));
  const cohortPage = (res, c, moduleId, error, code = 200) => {
    const mod = moduleById(moduleId) || MODULES[0];
    admin(res, c.name, adm.cohort({ c, mod, error, teams: teamsOf(c.id), rows: db.all("SELECT e.*, u.name FROM enrolments e JOIN users u ON u.id = e.user_id WHERE u.cohort_id = ? AND e.module_id = ? AND u.role = 'participant' ORDER BY u.name", c.id, mod.id) }), code);
  };
  A.get('/cohorts/:id', loadCohort, (req, res) => cohortPage(res, req.item, int(req.query.module)));
  A.post('/cohorts/:id', loadCohort, (req, res) => {
    const c = readCohort(req.body);
    if (!c[0]) return cohortPage(res, req.item, 1, 'Enter a cohort name.', 400);
    try { db.run('UPDATE cohorts SET name=?, start_date=?, end_date=?, status=?, standings_public=? WHERE id=?', ...c, req.id); } catch (e) { if (clash(e)) return cohortPage(res, req.item, 1, 'A cohort with this name already exists.', 400); throw e; }
    return res.redirect(303, `/admin/cohorts/${req.id}?m=saved`);
  });
  A.post('/cohorts/:id/scores', loadCohort, (req, res) => {
    const m = moduleById(int(req.body.module));
    if (!m) return notFound(res);
    const teams = teamsOf(req.id);
    db.tx(() => db.all('SELECT id FROM users WHERE cohort_id = ?', req.id).forEach((u) => saveScore(req.body, `u${u.id}`, u.id, m.id, teams)));
    return res.redirect(303, `/admin/cohorts/${req.id}?module=${m.id}&m=saved`);
  });
  A.post('/cohorts/:id/teams', loadCohort, (req, res) => {
    const name = str(req.body.name, 60);
    if (!name) return cohortPage(res, req.item, 1, 'Enter a team name.', 400);
    try { db.run('INSERT INTO teams (cohort_id, name, color) VALUES (?, ?, ?)', req.id, name, COLORS.includes(req.body.color) ? req.body.color : 'White'); } catch (e) { if (clash(e)) return cohortPage(res, req.item, 1, 'This cohort already has a team with that name.', 400); throw e; }
    return res.redirect(303, `/admin/cohorts/${req.id}?m=saved`);
  });
  A.post('/cohorts/:id/delete', loadCohort, (req, res) => { db.run('DELETE FROM cohorts WHERE id = ?', req.id); res.redirect(303, '/admin/cohorts?m=deleted'); });
  A.post('/teams/:id/delete', (req, res) => {
    const t = db.get('SELECT * FROM teams WHERE id = ?', req.id);
    if (!t) return notFound(res);
    db.run('DELETE FROM teams WHERE id = ?', t.id);
    return res.redirect(303, `/admin/cohorts/${t.cohort_id}?m=deleted`);
  });

  /* Resources, announcements and testimonials share one list-and-form pattern. */
  const crud = (table, title, view, list, read) => {
    const draw = (res, item = {}, error, code = 200) => admin(res, title, view({ rows: db.all(list), cohorts: cohorts(), item, error }), code);
    A.get(`/${table}`, (req, res) => draw(res, db.get(`SELECT * FROM ${table} WHERE id = ?`, int(req.query.edit)) || {}));
    A.post(`/${table}`, (req, res) => {
      const { error, ...v } = read(req.body), id = int(req.body.id), keys = Object.keys(v), vals = Object.values(v);
      if (error) return draw(res, { ...v, id }, error, 400);
      if (id) db.run(`UPDATE ${table} SET ${keys.map((k) => `${k} = ?`).join(', ')} WHERE id = ?`, ...vals, id);
      else db.run(`INSERT INTO ${table} (${keys.join(', ')}) VALUES (${keys.map(() => '?').join(', ')})`, ...vals);
      return res.redirect(303, `/admin/${table}?m=saved`);
    });
    A.post(`/${table}/:id/delete`, (req, res) => { db.run(`DELETE FROM ${table} WHERE id = ?`, req.id); res.redirect(303, `/admin/${table}?m=deleted`); });
  };
  crud('resources', 'Resources', adm.resources, 'SELECT r.*, c.name AS cohort FROM resources r LEFT JOIN cohorts c ON c.id = r.cohort_id ORDER BY r.module_id, r.id', (b) => {
    const v = { module_id: moduleById(int(b.module_id))?.id ?? 1, kind: pick(b.kind, RESOURCE_KIND, 'document'), title: str(b.title, 150), description: str(b.description, 1000), url: str(b.url, 500), cohort_id: validCohort(b.cohort_id), published: b.published ? 1 : 0 };
    const ok = v.kind === 'document' ? /^https?:\/\/\S+$/i.test(v.url) : youtubeId(v.url);
    return { ...v, error: !v.title ? 'Enter a title.' : ok ? null : v.kind === 'document' ? 'Enter a link that starts with https://.' : 'Enter a valid YouTube link.' };
  });
  crud('announcements', 'Announcements', adm.announcements, 'SELECT a.*, c.name AS cohort FROM announcements a LEFT JOIN cohorts c ON c.id = a.cohort_id ORDER BY a.id DESC', (b) => {
    const v = { title: str(b.title, 150), body: str(b.body, 4000), cohort_id: validCohort(b.cohort_id) };
    return { ...v, error: v.title && v.body ? null : 'Enter a title and a message.' };
  });
  crud('testimonials', 'Testimonials', adm.testimonials, 'SELECT * FROM testimonials ORDER BY id DESC', (b) => {
    const v = { name: str(b.name, 100), role: str(b.role, 150), quote: str(b.quote, 1500), video: str(b.video, 500), published: b.published ? 1 : 0 };
    return { ...v, error: !v.name || !v.quote ? 'Enter a name and a quote.' : v.video && !youtubeId(v.video) ? 'Enter a valid YouTube link, or leave it blank.' : null };
  });

  A.get('/settings', (_q, res) => admin(res, 'Settings', adm.settings({ s: db.settings(), mail: mailEnabled })));
  A.post('/settings', (req, res) => {
    const s = Object.fromEntries(['contact_email', ...[1, 2, 3].flatMap((i) => [`video${i}`, `video${i}_title`])].map((k) => [k, str(req.body[k])]));
    const error = s.contact_email && !isEmail(s.contact_email) ? 'Enter a valid contact email.' : [1, 2, 3].some((i) => !youtubeId(s[`video${i}`]) || !s[`video${i}_title`]) ? 'Each video needs a valid YouTube link and a title.' : null;
    if (error) return admin(res, 'Settings', adm.settings({ s, mail: mailEnabled, error }), 400);
    db.tx(() => Object.entries(s).forEach(([k, v]) => db.run('UPDATE settings SET v = ? WHERE k = ?', v, k)));
    return res.redirect(303, '/admin/settings?m=saved');
  });

  app.use((_q, res) => notFound(res));
  app.use((e, _req, res, _next) => {
    const code = e.status >= 400 && e.status < 500 ? e.status : 500;
    if (code === 500) console.error(e);
    if (res.headersSent) return;
    if (res.show) res.status(code).show({ title: 'Something went wrong', body: pub.message('Something went wrong', 'Please go back and try again.') });
    else res.status(code).send('Something went wrong.');
  });
  return app;
}
