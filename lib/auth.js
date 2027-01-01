import { randomBytes, randomInt, scrypt as scryptCb, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
const scrypt = promisify(scryptCb);
const OPTS = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const DAYS = 7;
const COOKIE = 'bob_session';

export async function hashPassword(pw) {
  const salt = randomBytes(16);
  return `${salt.toString('hex')}:${(await scrypt(pw, salt, 32, OPTS)).toString('hex')}`;
}
const DUMMY = await hashPassword(randomBytes(16).toString('hex'));
export async function verifyPassword(pw, stored) {
  const [salt, hash] = (stored || DUMMY).split(':'); // same work for unknown emails
  const ok = timingSafeEqual(await scrypt(pw, Buffer.from(salt, 'hex'), 32, OPTS), Buffer.from(hash, 'hex'));
  return ok && Boolean(stored);
}
export function tempPassword() {
  const abc = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no look-alike characters
  return Array.from({ length: 12 }, () => abc[randomInt(abc.length)]).join('');
}

const sha = (t) => createHash('sha256').update(t).digest('hex');
const readCookie = (req) => (req.headers.cookie || '').split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
const cookieOpts = (req) => ({ httpOnly: true, sameSite: 'lax', secure: req.secure, path: '/' });

export async function startSession(db, req, res, userId) {
  const token = randomBytes(32).toString('base64url');
  await db.batch([['DELETE FROM sessions WHERE expires < ?', Date.now()], ['INSERT INTO sessions VALUES (?, ?, ?)', sha(token), userId, Date.now() + DAYS * 864e5]]);
  res.cookie(COOKIE, token, { ...cookieOpts(req), maxAge: DAYS * 864e5 });
}
export async function endSession(db, req, res) {
  const t = readCookie(req);
  if (t) await db.run('DELETE FROM sessions WHERE token_hash = ?', sha(t));
  res.clearCookie(COOKIE, cookieOpts(req));
}
export const loadUser = (db) => async (req, res, next) => {
  const t = readCookie(req);
  req.user = t ? await db.get('SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires > ? AND u.active = 1', sha(t), Date.now()) : undefined;
  next();
};

/** Blocks form posts that come from another website (CSRF). */
export function sameOrigin(req, res, next) {
  if (req.method === 'GET' || req.method === 'HEAD') return next();
  const site = req.headers['sec-fetch-site'];
  let ok = site === 'same-origin';
  if (!site) { try { ok = new URL(req.headers.origin).host === req.headers.host; } catch { ok = false; } }
  return ok ? next() : res.status(403).send('Request blocked: it did not come from this website.');
}

/** Counts attempts in the database, because hosted copies of the site do not share memory. */
export function limiter(db, name, max, minutes) {
  const key = (k) => createHash('sha256').update(`${name}|${k}`).digest('hex'); // no raw emails or IPs stored
  return {
    /** Records an attempt. Returns true if it is over the limit. */
    async hit(k) {
      const now = Date.now();
      const [, r] = await db.batch([
        ['DELETE FROM rate_limits WHERE until <= ?', now],
        ['INSERT INTO rate_limits (k, n, until) VALUES (?, 1, ?) ON CONFLICT (k) DO UPDATE SET n = n + 1 RETURNING n', key(k), now + minutes * 6e4],
      ]);
      return Number(r.rows[0].n) > max;
    },
    clear: (k) => db.run('DELETE FROM rate_limits WHERE k = ?', key(k)),
  };
}
