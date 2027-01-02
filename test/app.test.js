import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openDb, playerStandings, teamStandings, publicName } from '../lib/db.js';
import { hashPassword } from '../lib/auth.js';
import { youtubeId } from '../lib/html.js';
import { createApp } from '../app.js';

// Set TEST_DB_URL to run the same tests against a real Turso/libSQL server.
const dir = mkdtempSync(join(tmpdir(), 'bob-test-'));
const db = await openDb(process.env.TEST_DB_URL || `file:${join(dir, 'test.db')}`);
const server = createApp(db).listen(0);
const url = `http://localhost:${server.address().port}`;
test.after(() => { server.close(); db.close(); rmSync(dir, { recursive: true, force: true }); });
await db.run("INSERT INTO users (role, name, email, pw_hash, must_change_pw) VALUES ('admin', 'A', 'admin@x.co', ?, 0)", await hashPassword('admin-password'));

function client() {
  let cookie = '';
  const go = async (path, body, headers = {}) => {
    const r = await fetch(url + path, { redirect: 'manual', method: body ? 'POST' : 'GET', body: body && new URLSearchParams(body), headers: { cookie, origin: url, ...headers } });
    const c = r.headers.getSetCookie()[0]; if (c) cookie = c.split(';')[0];
    return { status: r.status, to: r.headers.get('location'), text: await r.text() };
  };
  return go;
}
const admin = client(), ann = client(), ben = client();

test('public pages load and never mention an amount', async () => {
  for (const p of ['/', '/modules', '/modules/strategy', '/professor', '/pricing', '/standings', '/testimonials', '/enquire', '/login', '/privacy']) {
    const r = await client()(p);
    assert.equal(r.status, 200, p);
    assert.doesNotMatch(r.text, /youtu\.be|youtube[\w-]*\.com|ytimg|data-video=|<iframe/i, `${p} shows a video to visitors`);
    assert.doesNotMatch(r.text, /₹|\bINR\b|\bRs\.?\s?\d|\$\d/, p);
  }
  assert.equal((await client()('/nope')).status, 404);
});

test('private areas need a login, and forms from other sites are refused', async () => {
  assert.match((await client()('/admin')).to, /^\/login/);
  assert.match((await client()('/portal/team')).to, /^\/login/);
  assert.equal((await client()('/login', { email: 'a' }, { origin: 'https://evil.example' })).status, 403);
  assert.equal((await client()('/login', { email: 'admin@x.co', password: 'wrong' })).status, 401);
});

test('request, approval, first login, scores and standings', async () => {
  assert.equal((await client()('/enquire', { name: '<b>Ann</b> Lee', email: 'ann@x.co', plan: 'base', modules: '2', message: 'hi' })).to, '/enquire/sent');
  assert.equal((await db.get('SELECT modules FROM requests')).modules, '2');
  // the picker's choice arrives ticked, "All 5" needs no ticks, and too many are refused
  const ticked = async (q) => [...(await client()(`/enquire?${q}`)).text.matchAll(/name="modules" value="(\d)"[^>]*checked/g)].map((m) => m[1]).join();
  assert.equal(await ticked('plan=intermediate&modules=4&modules=2&modules=9'), '2,4');
  assert.equal(await ticked('plan=advanced'), '1,2,3,4,5');
  assert.equal((await client()('/enquire', [['name', 'B'], ['email', 'b@x.co'], ['plan', 'base'], ['modules', '1'], ['modules', '2']])).status, 400);
  assert.equal((await admin('/login', { email: 'ADMIN@x.co', password: 'admin-password' })).to, '/admin');
  const list = await admin('/admin/requests');
  assert.match(list.text, /&lt;b&gt;Ann/); assert.doesNotMatch(list.text, /<b>Ann/);
  assert.equal((await admin('/admin/cohorts', { name: 'C1', status: 'active', standings_public: '1' })).to, '/admin/cohorts/1?m=created');

  // plan and module count must agree
  assert.equal((await admin('/admin/requests/1/approve', [['plan', 'base'], ['modules', '1'], ['modules', '2']])).status, 400);
  const made = await admin('/admin/requests/1/approve', { plan: 'base', modules: '2', cohort_id: '1' });
  const pw = made.text.match(/Temporary password: (\w+)/)[1];
  assert.equal((await db.get('SELECT status FROM requests')).status, 'approved');

  await ann('/login', { email: 'ann@x.co', password: pw });
  assert.equal((await ann('/portal')).to, '/password');
  assert.equal((await ann('/password', { current: pw, next: 'my-own-password', again: 'my-own-password' })).to, '/portal?m=pw');
  assert.equal((await ann('/portal/resources/2')).status, 200);
  assert.equal((await ann('/portal/resources/1')).status, 403);
  assert.equal((await ann('/admin')).to, '/portal');
  assert.equal((await ann('/admin/settings', { contact_email: 'x@x.co' })).to, '/portal');

  const b = await admin('/admin/participants/new', { name: 'Ben Roy', email: 'ben@x.co', plan: 'base', modules: '2', cohort_id: '1' });
  await ben('/login', { email: 'ben@x.co', password: b.text.match(/Temporary password: (\w+)/)[1] });
  const [u1, u2] = (await db.all("SELECT id FROM users WHERE role='participant' ORDER BY id")).map((u) => u.id);
  await admin('/admin/cohorts/1/scores', { module: '2', [`u${u1}_team`]: '1', [`u${u1}_status`]: 'completed', [`u${u1}_points`]: '70', [`u${u2}_team`]: '2', [`u${u2}_status`]: 'completed', [`u${u2}_points`]: '90' });
  assert.deepEqual((await playerStandings(db, 1, 2)).map((r) => [r.id, r.rank]), [[u2, 1], [u1, 2]]);
  assert.deepEqual((await teamStandings(db, 1, 2)).map((r) => r.id), [2, 1]);
  const seen = await client()('/standings?cohort=1&module=2');
  assert.match(seen.text, /Ben R\./); assert.doesNotMatch(seen.text, /Ben Roy|ben@x\.co/);

  // draft and other-cohort resources stay hidden
  await admin('/admin/resources', { module_id: '2', kind: 'rule_video', title: 'Shown', url: 'https://youtu.be/lCmxSR-JHkI', published: '1' });
  await admin('/admin/resources', { module_id: '2', kind: 'rule_video', title: 'DraftOne', url: 'https://youtu.be/lCmxSR-JHkI' });
  assert.equal((await admin('/admin/resources', { module_id: '2', kind: 'document', title: 'Bad', url: 'javascript:alert(1)' })).status, 400);
  const room = (await ann('/portal/resources/2')).text;
  assert.match(room, /Shown/); assert.doesNotMatch(room, /DraftOne/); assert.match(room, /2nd of 2/);

  // every signed-in page opens
  for (const p of ['', '/requests', '/requests/1', '/participants', '/participants/new', `/participants/${u1}`, '/cohorts', '/cohorts/1', '/resources', '/resources?edit=1', '/announcements', '/testimonials', '/settings']) assert.equal((await admin(`/admin${p}`)).status, 200, p);
  for (const p of ['', '/resources', '/team', '/profile']) assert.equal((await ann(`/portal${p}`)).status, 200, p);

  // introduction videos are on the participant's side of the login only
  assert.equal((await ann('/portal/resources')).text.match(/data-video=/g).length, 3);
  assert.match((await client()('/portal/resources')).to, /^\/login/);

  // private cohort disappears from the public page
  await admin('/admin/cohorts/1', { name: 'C1', status: 'active' });
  assert.doesNotMatch((await client()('/standings?cohort=1')).text, /Ben R/);
  // switching a login off ends the session
  await admin(`/admin/participants/${u1}`, { name: 'Ann Lee', email: 'ann@x.co', plan: 'base', modules: '2', cohort_id: '1', course_status: 'completed' });
  assert.match((await ann('/portal')).to, /^\/login/);
});

test('deleting cleans up, and repeated bad logins are stopped', async () => {
  assert.equal((await admin('/admin/teams/1/delete', { x: '1' })).status, 303);
  assert.equal((await admin('/admin/cohorts/1/delete', { x: '1' })).status, 303);
  assert.equal((await db.get('SELECT COUNT(*) AS n FROM teams')).n, 0);
  assert.equal((await db.get('SELECT COUNT(*) AS n FROM enrolments WHERE team_id IS NOT NULL')).n, 0);
  const { id } = await db.get("SELECT id FROM users WHERE email = 'ben@x.co'");
  await admin(`/admin/participants/${id}/delete`, { x: '1' });
  assert.equal((await db.get('SELECT COUNT(*) AS n FROM enrolments WHERE user_id = ?', id)).n, 0);
  const dup = { name: 'Ann', email: 'ann@x.co', plan: 'base', modules: '1' };
  assert.match((await admin('/admin/participants/new', dup)).text, /already exists/);
  let r; for (let i = 0; i < 9; i++) r = await client()('/login', { email: 'nobody@x.co', password: 'bad' });
  assert.equal(r.status, 429);
});

test('helpers', () => {
  for (const u of ['https://youtu.be/lCmxSR-JHkI?si=x', 'https://www.youtube.com/watch?app=desktop&v=lCmxSR-JHkI', 'lCmxSR-JHkI']) assert.equal(youtubeId(u), 'lCmxSR-JHkI');
  assert.equal(youtubeId('https://example.com'), null);
  assert.equal(publicName({ name: 'Ann Lee', name_display: 'hidden' }), 'Anonymous player');
});
