import { existsSync } from 'node:fs';
if (existsSync('.env')) process.loadEnvFile('.env');
const { openDb } = await import('./lib/db.js');
const { hashPassword, tempPassword } = await import('./lib/auth.js');
const { createApp } = await import('./app.js');

const { PORT = 3000, DB_PATH = 'data/business-on-board.db', ADMIN_EMAIL, ADMIN_PASSWORD, TRUST_PROXY, SITE_URL } = process.env;
const db = openDb(DB_PATH);

if (!db.get("SELECT id FROM users WHERE role = 'admin'")) {
  if (!ADMIN_EMAIL) { console.error('Set ADMIN_EMAIL (in .env or your host’s settings) to create the first admin account.'); process.exit(1); }
  const pw = ADMIN_PASSWORD || tempPassword();
  db.run("INSERT INTO users (role, name, email, pw_hash) VALUES ('admin', 'Administrator', ?, ?)", ADMIN_EMAIL.toLowerCase(), await hashPassword(pw));
  console.log(`Admin account created for ${ADMIN_EMAIL}.${ADMIN_PASSWORD ? '' : ` Temporary password: ${pw}`}`);
}
const server = createApp(db, { trustProxy: TRUST_PROXY, siteUrl: SITE_URL }).listen(PORT, () => console.log(`Business on Board is running at http://localhost:${PORT}`));
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => server.close(() => { db.close(); process.exit(0); }));
