import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { query } from './db.js';

const HOURS = 8;
const hash = (token) => createHash('sha256').update(token).digest('hex');
const cookie = { httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production', path: '/api/admin' };
const token = (req) => /(?:^|;\s*)admin_session=([a-f0-9]{64})/.exec(req.headers.cookie || '')?.[1];
// The owner login is fixed in server/.env. Only the developer can change it.
const same = (a, b) => timingSafeEqual(Buffer.from(hash(a)), Buffer.from(hash(b)));

export async function requireAdmin(req, res, next) {
  const t = token(req);
  const found = t ? await query('SELECT 1 FROM sessions WHERE token_hash = $1 AND expires_at > $2', [hash(t), Date.now()]) : [];
  if (!found.length) return res.status(401).json({ error: 'Please log in.' });
  next();
}

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 5, skipSuccessfulRequests: true,
  standardHeaders: 'draft-8', legacyHeaders: false,
  message: { error: 'Too many attempts. Wait 15 minutes.' },
});

export const auth = Router();
auth.post('/login', limiter, async (req, res) => {
  const { username, password } = req.body ?? {};
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) return res.status(503).json({ error: 'Admin login is not set up.' });
  const emailOk = same(String(username ?? '').trim().toLowerCase(), ADMIN_EMAIL.trim().toLowerCase());
  const passwordOk = same(String(password ?? ''), ADMIN_PASSWORD);
  if (!emailOk || !passwordOk) return res.status(401).json({ error: 'Wrong email or password.' });

  const t = randomBytes(32).toString('hex');
  await query('DELETE FROM sessions WHERE expires_at <= $1', [Date.now()]);
  await query('INSERT INTO sessions (token_hash, expires_at) VALUES ($1, $2)', [hash(t), Date.now() + HOURS * 3600e3]);
  res.cookie('admin_session', t, { ...cookie, maxAge: HOURS * 3600e3 }).json({ ok: true });
});
auth.post('/logout', requireAdmin, async (req, res) => {
  await query('DELETE FROM sessions WHERE token_hash = $1', [hash(token(req))]);
  res.clearCookie('admin_session', cookie).json({ ok: true });
});
