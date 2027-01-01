// Runs the site with sample data in a temporary database. Nothing is kept, and your real database is not touched.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openDb } from '../lib/db.js';
import { hashPassword } from '../lib/auth.js';
import { createApp } from '../app.js';
import { COLORS, PLANS } from '../lib/content.js';

const dir = mkdtempSync(join(tmpdir(), 'bob-demo-'));
process.on('exit', () => rmSync(dir, { recursive: true, force: true }));
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => process.exit(0));
const db = await openDb(`file:${join(dir, 'demo.db')}`);
const PW = 'demo-password';
const hash = await hashPassword(PW);
await db.run("UPDATE settings SET v = 'hello@example.com' WHERE k = 'contact_email'");
await db.run("INSERT INTO users (role, name, email, pw_hash, must_change_pw) VALUES ('admin', 'Demo Admin', 'admin@example.com', ?, 0)", hash);
const people = ['Ananya Sharma', 'Rohan Mehta', 'Priya Nair', 'Kabir Singh', 'Isha Verma', 'Arjun Rao', 'Meera Iyer', 'Dev Patel', 'Sara Khan', 'Vikram Joshi', 'Nisha Gupta', 'Aditya Kulkarni'];
for (const [ci, c] of [['Sample Cohort A', '2026-11-02', '2027-02-26', 'active'], ['Sample Cohort B', '2026-06-01', '2026-09-25', 'completed']].entries()) {
  const cid = Number((await db.run('INSERT INTO cohorts (name, start_date, end_date, status) VALUES (?, ?, ?, ?)', ...c)).lastInsertRowid);
  const teams = [];
  for (const x of COLORS.slice(0, 4)) teams.push(Number((await db.run('INSERT INTO teams (cohort_id, name, color) VALUES (?, ?, ?)', cid, `${x} Team`, x)).lastInsertRowid));
  for (const [i, name] of (ci ? [...people].reverse() : people).entries()) {
    const plan = i % 5 === 4 ? 'base' : i % 3 === 2 ? 'intermediate' : 'advanced';
    const email = ci === 0 && i === 0 ? 'participant@example.com' : `${name.split(' ')[0].toLowerCase()}${cid}@example.com`;
    const uid = Number((await db.run('INSERT INTO users (name, email, organisation, pw_hash, must_change_pw, plan, cohort_id, course_status, enrolled_at) VALUES (?, ?, ?, ?, 0, ?, ?, ?, ?)', name, email, 'Sample Institute', hash, plan, cid, ci ? 'completed' : 'in_progress', ci ? '2026-05-20' : '2026-10-21')).lastInsertRowid);
    for (let m = 1; m <= PLANS[plan].count; m++) {
      const played = ci || m <= 3;
      await db.run('INSERT INTO enrolments VALUES (?, ?, ?, ?, ?)', uid, m, teams[(i + m) % 4], played ? 'completed' : m === 4 ? 'in_progress' : 'not_started', played ? 60 + ((i * 17 + m * 23 + ci * 11) % 41) : null);
    }
  }
}
const V = ['lCmxSR-JHkI', 'XCqTNhNm2FM', 'NaEwDa8kF5o'];
for (let m = 1; m <= 5; m++) await db.run("INSERT INTO resources (module_id, kind, title, description, url) VALUES (?, 'rule_video', ?, 'Placeholder video. Replace it with the rule video for this module.', ?)", m, `Sample rule video: module ${m}`, `https://youtu.be/${V[m % 3]}`);
await db.run("INSERT INTO announcements (title, body) VALUES ('Sample announcement', 'Module 4 begins next week. Watch the rule video before you arrive.')");
for (let i = 1; i <= 3; i++) await db.run('INSERT INTO testimonials (name, role, quote, published) VALUES (?, ?, ?, 1)', `Sample participant ${i}`, 'Placeholder', 'This is placeholder text. A real participant’s words will go here once you add them from the admin area.');
await db.run("INSERT INTO requests (name, email, organisation, plan, message) VALUES ('Sample Visitor', 'visitor@example.com', 'Sample College', 'intermediate', 'I would like to know more about strategy and negotiation.')");

const port = process.env.PORT || 3000;
createApp(db, { demo: true }).listen(port, '127.0.0.1', () => console.log(`Demo running at http://localhost:${port}\n  Admin:       admin@example.com / ${PW}\n  Participant: participant@example.com / ${PW}`));
