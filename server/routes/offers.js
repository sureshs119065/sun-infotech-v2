import { Router } from 'express';
import { query } from '../db.js';
import { requireAdmin } from '../auth.js';

const read = async () => {
  const row = (await query('SELECT data FROM offers WHERE id = 1'))[0];
  return row ? JSON.parse(row.data) : { active: false, title: '', message: '', ends: '' };
};
const text = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');

export const offers = Router();
offers.get('/', async (req, res) => res.json(await read()));

export const adminOffers = Router();
adminOffers.use(requireAdmin, (req, res, next) => (req.get('X-Admin') ? next() : res.status(403).json({ error: 'Not allowed.' })));
adminOffers.get('/', async (req, res) => res.json(await read()));
adminOffers.put('/', async (req, res) => {
  const b = req.body ?? {};
  const offer = { active: Boolean(b.active), title: text(b.title, 60), message: text(b.message, 140), ends: /^\d{4}-\d{2}-\d{2}$/.test(b.ends) ? b.ends : '' };
  if (offer.active && !offer.title) return res.status(400).json({ error: 'Give the offer a title.' });
  await query('INSERT INTO offers (id, data) VALUES (1, $1) ON CONFLICT (id) DO UPDATE SET data = excluded.data', [JSON.stringify(offer)]);
  res.json(offer);
});
