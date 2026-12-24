import { Router } from 'express';
import { query } from '../db.js';

export const track = Router();
track.post('/', async (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.slice(0, 80) : '';
  if (name && !(await query('SELECT 1 FROM products WHERE name = $1', [name])).length) return res.status(204).end();
  await query('INSERT INTO views (day, name, total) VALUES (CURRENT_DATE, $1, 1) ON CONFLICT (day, name) DO UPDATE SET total = views.total + 1', [name]);
  res.status(204).end();
});
