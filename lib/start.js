import { openDb } from './db.js';
import { hashPassword, tempPassword } from './auth.js';
import { createApp } from '../app.js';

/** Opens the database, creates the first admin if there is none, and returns the ready app. */
export async function start(env) {
  const hosted = Boolean(env.VERCEL);
  const missing = ['ADMIN_EMAIL', ...(hosted ? ['TURSO_DATABASE_URL', 'TURSO_AUTH_TOKEN', 'ADMIN_PASSWORD'] : [])].filter((k) => !env[k]);
  if (missing.length) throw Object.assign(new Error(`Missing settings: ${missing.join(', ')}`), { missing });
  if (env.ADMIN_PASSWORD && env.ADMIN_PASSWORD.length < 10) throw Object.assign(new Error('ADMIN_PASSWORD must have at least 10 characters'), { missing: ['ADMIN_PASSWORD (at least 10 characters)'] });
  const db = await openDb(env.TURSO_DATABASE_URL || `file:${env.DB_PATH || 'data/business-on-board.db'}`, env.TURSO_AUTH_TOKEN);
  if (!(await db.get("SELECT id FROM users WHERE role = 'admin'"))) {
    const pw = env.ADMIN_PASSWORD || tempPassword();
    await db.run("INSERT OR IGNORE INTO users (role, name, email, pw_hash) VALUES ('admin', 'Administrator', ?, ?)", env.ADMIN_EMAIL.trim().toLowerCase(), await hashPassword(pw));
    console.log(`Admin account created.${env.ADMIN_PASSWORD ? '' : ` Temporary password: ${pw}`}`);
  }
  return { db, app: createApp(db, { trustProxy: hosted ? 1 : env.TRUST_PROXY, siteUrl: env.SITE_URL }) };
}
