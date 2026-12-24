import { Router } from 'express';
import { query } from '../db.js';

export const products = Router();
const CATEGORIES = ['mobiles', 'laptops', 'desktops', 'accessories'];
const CLICKS = { HS_phones: 'mobiles', HS_tablets: 'mobiles', HS_desktops: 'desktops', HS_laptops: 'laptops', HS_audio: 'accessories', HS_keyboards: 'accessories' };
const SORTS = { name: 'name', price_asc: 'price_inr', price_desc: 'price_inr DESC' };
const COLUMNS = 'id, slug, name, brand, category, description, price_inr, available, image, specs, images';
const whole = (v) => (/^\d{1,9}$/.test(v ?? '') ? Number(v) : null);

// GET /api/products?category=&q=&minPrice=&maxPrice=&sort=&page=&limit=
products.get('/', async (req, res) => {
  const text = (key) => (typeof req.query[key] === 'string' ? req.query[key].trim() : '');
  const where = ['hidden = 0'], args = [];

  // Accepts a group name or a 3D click name such as "HS_phones".
  const asked = text('category');
  const category = Object.hasOwn(CLICKS, asked) ? CLICKS[asked] : asked;
  if (category) {
    if (!CATEGORIES.includes(category)) return res.status(400).json({ error: 'Unknown category' });
    where.push('category = ?'); args.push(category);
  }
  const q = text('q').slice(0, 60);
  if (q) {
    const like = `%${q.replace(/[\\%_]/g, '\\$&')}%`;
    where.push(`(name ILIKE ? OR brand ILIKE ? OR description ILIKE ?)`);
    args.push(like, like, like);
  }
  for (const [key, op] of [['minPrice', '>='], ['maxPrice', '<=']]) {
    const value = whole(text(key));
    if (value !== null) { where.push(`price_inr ${op} ?`); args.push(value); }
  }

  const filter = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const order = Object.hasOwn(SORTS, text('sort')) ? SORTS[text('sort')] : SORTS.name;
  const limit = Math.min(whole(text('limit')) || 24, 48);
  const page = whole(text('page')) || 1;
  // Turns each ? into Postgres's $1, $2, ...
  const numbered = (sql) => { let n = 0; return sql.replace(/\?/g, () => `$${++n}`); };
  const [{ total }] = await query(numbered(`SELECT COUNT(*)::int AS total FROM products ${filter}`), args);
  const items = await query(numbered(`SELECT ${COLUMNS} FROM products ${filter} ORDER BY ${order}, id LIMIT ? OFFSET ?`),
    [...args, limit, (page - 1) * limit]);
  res.json({ items, total, page, limit });
});

// GET /api/products/:id (number or slug)
products.get('/:id', async (req, res) => {
  const key = whole(req.params.id) === null ? 'slug' : 'id';
  const [item] = await query(`SELECT ${COLUMNS} FROM products WHERE ${key} = $1 AND hidden = 0`, [req.params.id]);
  if (!item) return res.status(404).json({ error: 'Product not found' });
  res.json(item);
});
