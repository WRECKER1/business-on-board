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

export function startSession(db, req, res, userId) {
  const token = randomBytes(32).toString('base64url');
  db.run('DELETE FROM sessions WHERE expires < ?', Date.now());
  db.run('INSERT INTO sessions VALUES (?, ?, ?)', sha(token), userId, Date.now() + DAYS * 864e5);
  res.cookie(COOKIE, token, { ...cookieOpts(req), maxAge: DAYS * 864e5 });
}
export function endSession(db, req, res) {
  const t = readCookie(req);
  if (t) db.run('DELETE FROM sessions WHERE token_hash = ?', sha(t));
  res.clearCookie(COOKIE, cookieOpts(req));
}
export const loadUser = (db) => (req, res, next) => {
  const t = readCookie(req);
  req.user = t ? db.get('SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires > ? AND u.active = 1', sha(t), Date.now()) : undefined;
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

export function limiter(max, minutes) {
  const hits = new Map();
  setInterval(() => { for (const [k, v] of hits) if (v.until < Date.now()) hits.delete(k); }, 60_000).unref();
  return {
    blocked: (k) => { const h = hits.get(k); return Boolean(h && h.until > Date.now() && h.n >= max); },
    hit: (k) => { const h = hits.get(k); if (h && h.until > Date.now()) h.n++; else hits.set(k, { n: 1, until: Date.now() + minutes * 6e4 }); },
    clear: (k) => hits.delete(k),
  };
}
