import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS settings (k TEXT PRIMARY KEY, v TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS cohorts (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE, start_date TEXT, end_date TEXT,
  status TEXT NOT NULL DEFAULT 'upcoming', standings_public INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS teams (
  id INTEGER PRIMARY KEY, cohort_id INTEGER NOT NULL REFERENCES cohorts(id) ON DELETE CASCADE,
  name TEXT NOT NULL, color TEXT NOT NULL, UNIQUE (cohort_id, name));
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY, role TEXT NOT NULL DEFAULT 'participant', name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE, organisation TEXT NOT NULL DEFAULT '',
  pw_hash TEXT NOT NULL, must_change_pw INTEGER NOT NULL DEFAULT 1, active INTEGER NOT NULL DEFAULT 1,
  plan TEXT, cohort_id INTEGER REFERENCES cohorts(id) ON DELETE SET NULL,
  course_status TEXT NOT NULL DEFAULT 'enrolled', name_display TEXT NOT NULL DEFAULT 'initial',
  enrolled_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS enrolments (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, module_id INTEGER NOT NULL,
  team_id INTEGER REFERENCES teams(id) ON DELETE SET NULL, status TEXT NOT NULL DEFAULT 'not_started',
  points REAL, PRIMARY KEY (user_id, module_id));
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS rate_limits (k TEXT PRIMARY KEY, n INTEGER NOT NULL, until INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS requests (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL, organisation TEXT NOT NULL DEFAULT '',
  plan TEXT NOT NULL, modules TEXT NOT NULL DEFAULT '', message TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'new',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS resources (
  id INTEGER PRIMARY KEY, module_id INTEGER NOT NULL, kind TEXT NOT NULL, title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '', url TEXT NOT NULL,
  cohort_id INTEGER REFERENCES cohorts(id) ON DELETE CASCADE, published INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS announcements (
  id INTEGER PRIMARY KEY, title TEXT NOT NULL, body TEXT NOT NULL,
  cohort_id INTEGER REFERENCES cohorts(id) ON DELETE CASCADE, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS testimonials (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, role TEXT NOT NULL DEFAULT '', quote TEXT NOT NULL,
  video TEXT NOT NULL DEFAULT '', published INTEGER NOT NULL DEFAULT 0);
`;

const DEFAULTS = {
  contact_email: process.env.CONTACT_EMAIL || '',
  video1: 'https://youtu.be/XCqTNhNm2FM', video1_title: 'Outpost: introduction and props',
  video2: 'https://youtu.be/lCmxSR-JHkI', video2_title: 'Outpost: setting up the game',
  video3: 'https://youtu.be/NaEwDa8kF5o', video3_title: 'Outpost: game play',
};

/** `url` is a Turso address (libsql://...) when hosted, or file:path for a database on this computer. */
export async function openDb(url, authToken) {
  if (url.startsWith('file:')) mkdirSync(dirname(url.slice(5)), { recursive: true });
  // The web version has no machine-specific files, which suits serverless hosts.
  const { createClient } = await (url.startsWith('file:') ? import('@libsql/client') : import('@libsql/client/web'));
  const client = createClient({ url, authToken });
  const args = (a) => a.map((v) => v ?? null);
  const db = {
    all: async (sql, ...a) => (await client.execute({ sql, args: args(a) })).rows,
    get: async (sql, ...a) => (await client.execute({ sql, args: args(a) })).rows[0],
    run: (sql, ...a) => client.execute({ sql, args: args(a) }),
    /** Runs every [sql, ...args] statement together: all succeed or none do. */
    batch: (list) => (list.length ? client.batch(list.map(([sql, ...a]) => ({ sql, args: args(a) })), 'write') : []),
    settings: async () => Object.fromEntries((await db.all('SELECT k, v FROM settings')).map((r) => [r.k, r.v])),
    close: () => client.close(),
  };
  await db.batch([
    ...SCHEMA.split(';').map((x) => x.trim()).filter(Boolean).map((x) => [x]),
    ...Object.entries(DEFAULTS).map(([k, v]) => ['INSERT OR IGNORE INTO settings (k, v) VALUES (?, ?)', k, v]),
  ]);
  if (!(await db.all('PRAGMA table_info(requests)')).some((c) => c.name === 'modules')) await db.run("ALTER TABLE requests ADD COLUMN modules TEXT NOT NULL DEFAULT ''");
  return db;
}

export const publicName = (u) => {
  if (u.name_display === 'hidden') return 'Anonymous player';
  if (u.name_display === 'full') return u.name;
  const parts = u.name.trim().split(/\s+/);
  return parts.length > 1 ? `${parts[0]} ${parts.at(-1)[0].toUpperCase()}.` : parts[0];
};

/** Adds `rank` to rows already sorted by points, sharing a rank on ties (1, 2, 2, 4). */
export function rank(rows) {
  let last = null, r = 0;
  return rows.map((row, i) => { if (row.points !== last) { r = i + 1; last = row.points; } return { ...row, rank: r }; });
}

/** Player standings. With a module: that module's points and team. Without: total across modules. */
export async function playerStandings(db, cohortId, moduleId = null) {
  const where = "u.cohort_id = ? AND u.active = 1 AND u.role = 'participant' AND u.course_status <> 'withdrawn' AND e.points IS NOT NULL";
  return rank(moduleId
    ? await db.all(`SELECT u.id, u.name, u.name_display, e.points, 1 AS played, t.name AS team, t.color
        FROM enrolments e JOIN users u ON u.id = e.user_id LEFT JOIN teams t ON t.id = e.team_id
        WHERE ${where} AND e.module_id = ? ORDER BY e.points DESC, u.id`, cohortId, moduleId)
    : await db.all(`SELECT u.id, u.name, u.name_display, ROUND(SUM(e.points), 2) AS points, COUNT(*) AS played
        FROM enrolments e JOIN users u ON u.id = e.user_id
        WHERE ${where} GROUP BY u.id ORDER BY points DESC, u.id`, cohortId));
}

/** Team standings for one module: average of members' points, so uneven team sizes stay fair. */
export const teamStandings = async (db, cohortId, moduleId) => rank(await db.all(
  `SELECT t.id, t.name AS team, t.color, ROUND(AVG(e.points), 2) AS points, COUNT(*) AS players
   FROM enrolments e JOIN users u ON u.id = e.user_id JOIN teams t ON t.id = e.team_id
   WHERE u.cohort_id = ? AND u.active = 1 AND u.course_status <> 'withdrawn' AND e.module_id = ? AND e.points IS NOT NULL
   GROUP BY t.id ORDER BY points DESC, t.id`, cohortId, moduleId));
