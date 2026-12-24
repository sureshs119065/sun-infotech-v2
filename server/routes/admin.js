import express, { Router } from 'express';
import { randomBytes } from 'node:crypto';
import { query } from '../db.js';
import { auth, requireAdmin } from '../auth.js';
import { saveImage, removeImage } from '../uploads.js';

export const admin = Router();

// Changes must come from the admin page: other sites cannot add this header.
admin.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  if (req.method !== 'GET' && req.get('X-Admin') !== '1') return res.status(403).json({ error: 'Forbidden' });
  next();
});
admin.use(auth);
admin.use(requireAdmin); // every route below needs a logged-in owner

const find = async (id) => (await query('SELECT * FROM products WHERE id = $1', [id]))[0];
const values = (p) => [p.name, p.brand, p.category, p.description, p.price_inr, p.available, p.hidden, p.specs];
admin.param('id', (req, res, next, id) => (/^\d{1,9}$/.test(id) ? next() : missing(res)));

function read(body = {}) {
  const text = (v, max) => (typeof v === 'string' && v.trim().length <= max ? v.trim() : null);
  const p = {
    name: text(body.name, 80), brand: text(body.brand, 40), description: text(body.description ?? '', 1000),
    category: ['mobiles', 'laptops', 'desktops', 'accessories'].includes(body.category) ? body.category : null,
    price_inr: Number.isInteger(body.price_inr) && body.price_inr > 0 && body.price_inr <= 10_000_000 ? body.price_inr : null,
    specs: text(body.specs ?? '', 2000),
    available: body.available ? 1 : 0, hidden: body.hidden ? 1 : 0,
  };
  return p.name && p.brand && p.description !== null && p.specs !== null && p.category && p.price_inr ? p : null;
}
const invalid = (res) => res.status(400).json({ error: 'Check the name, brand, category and price.' });
const missing = (res) => res.status(404).json({ error: 'Product not found' });

admin.get('/products', async (req, res) => res.json(await query('SELECT * FROM products ORDER BY name, id')));

admin.post('/products', async (req, res) => {
  const p = read(req.body);
  if (!p) return invalid(res);
  const slug = `${p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${randomBytes(3).toString('hex')}`;
  const [item] = await query(`INSERT INTO products (name, brand, category, description, price_inr, available, hidden, specs, slug)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`, [...values(p), slug]);
  res.status(201).json(item);
});

admin.put('/products/:id', async (req, res) => {
  const p = read(req.body);
  if (!p) return invalid(res);
  const [item] = await query(`UPDATE products SET name=$1, brand=$2, category=$3, description=$4,
    price_inr=$5, available=$6, hidden=$7, specs=$8 WHERE id=$9 RETURNING *`, [...values(p), req.params.id]);
  if (!item) return missing(res);
  res.json(item);
});

admin.delete('/products/:id', async (req, res) => {
  const [item] = await query('DELETE FROM products WHERE id = $1 RETURNING image, images', [req.params.id]);
  if (!item) return missing(res);
  for (const url of new Set([item.image, ...JSON.parse(item.images || '[]')])) await removeImage(url);
  res.json({ ok: true });
});

// The file's first bytes decide its type, not its name or header.
const kind = (b) =>
  b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])) ? 'jpg'
    : b.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')) ? 'png'
      : b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP' ? 'webp' : null;

admin.put('/products/:id/image', express.raw({ type: ['image/jpeg', 'image/png', 'image/webp'], limit: '2mb' }), async (req, res) => {
  const item = await find(req.params.id);
  if (!item) return missing(res);
  const ext = Buffer.isBuffer(req.body) && kind(req.body);
  if (!ext) return res.status(415).json({ error: 'Use a JPG, PNG or WebP image.' });
  const name = `${randomBytes(16).toString('hex')}.${ext}`;
  const url = await saveImage(name, req.body, ext === 'jpg' ? 'image/jpeg' : `image/${ext}`);
  await query('UPDATE products SET image = $1 WHERE id = $2', [url, item.id]);
  await removeImage(item.image);
  res.json(await find(item.id));
});

// Up to 6 pictures per product. The first one is the main picture.
const list = (item) => { const all = JSON.parse(item.images || '[]'); return all.length || !item.image ? all : [item.image]; };
const keep = (id, all) => query('UPDATE products SET images = $1, image = $2 WHERE id = $3', [JSON.stringify(all), all[0] ?? null, id]);

admin.post('/products/:id/images', express.raw({ type: ['image/jpeg', 'image/png', 'image/webp'], limit: '2mb' }), async (req, res) => {
  const item = await find(req.params.id);
  if (!item) return missing(res);
  const ext = Buffer.isBuffer(req.body) && kind(req.body);
  if (!ext) return res.status(415).json({ error: 'Use a JPG, PNG or WebP image.' });
  const all = list(item);
  if (all.length >= 6) return res.status(400).json({ error: 'A product can have 6 pictures at most.' });
  all.push(await saveImage(`${randomBytes(16).toString('hex')}.${ext}`, req.body, ext === 'jpg' ? 'image/jpeg' : `image/${ext}`));
  await keep(item.id, all);
  res.json(await find(item.id));
});

admin.delete('/products/:id/images', async (req, res) => {
  const item = await find(req.params.id);
  if (!item) return missing(res);
  const all = list(item);
  if (!all.includes(req.body?.url)) return res.status(404).json({ error: 'Picture not found' });
  await keep(item.id, all.filter((u) => u !== req.body.url));
  await removeImage(req.body.url);
  res.json(await find(item.id));
});

admin.get('/stats', async (req, res) => {
  const days = await query("SELECT to_char(day, 'YYYY-MM-DD') AS day, total FROM views WHERE name = '' AND day > CURRENT_DATE - 14 ORDER BY day");
  const products = await query("SELECT name, SUM(total)::int AS total FROM views WHERE name <> '' GROUP BY name ORDER BY total DESC");
  const [{ visits }] = await query("SELECT COALESCE(SUM(total), 0)::int AS visits FROM views WHERE name = ''");
  res.json({ days, products, visits });
});
