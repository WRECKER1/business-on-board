// Runs the site on your own computer or on a normal server. Vercel uses api/index.js instead.
import { existsSync } from 'node:fs';
if (existsSync('.env')) process.loadEnvFile('.env');
const { start } = await import('./lib/start.js');

const { PORT = 3000 } = process.env;
const { db, app } = await start(process.env).catch((e) => { console.error(e.message); process.exit(1); });
const server = app.listen(PORT, () => console.log(`Business on Board is running at http://localhost:${PORT}`));
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => server.close(() => { db.close(); process.exit(0); }));
