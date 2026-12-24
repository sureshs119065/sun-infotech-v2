import express from 'express';
import 'dotenv/config';
import helmet from 'helmet';
import compression from 'compression';
import { rateLimit } from 'express-rate-limit';
import { fileURLToPath } from 'node:url';
import { products } from './routes/products.js';
import { track } from './routes/track.js';
import { admin } from './routes/admin.js';
import { offers, adminOffers } from './routes/offers.js';

const app = express();
app.disable('x-powered-by');
// Set TRUST_PROXY=1 behind one reverse proxy, so login limits see the real visitor.
if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY));
const live = process.env.NODE_ENV === 'production';
app.use(helmet({ contentSecurityPolicy: { directives: {
  'script-src': ["'self'", "'wasm-unsafe-eval'"], // wasm: model decompression
  'img-src': ["'self'", 'data:', 'blob:', new URL(process.env.SUPABASE_URL).origin],
  'connect-src': ["'self'", 'blob:'],
  'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
  'font-src': ["'self'", 'https://fonts.gstatic.com'],
  'upgrade-insecure-requests': live ? [] : null,
} } }));
app.use(compression());
app.use('/api', rateLimit({ windowMs: 60_000, limit: 300, standardHeaders: 'draft-8', legacyHeaders: false }));
app.use(express.json({ limit: '50kb' }));
app.use('/api/products', products);
app.use('/api/track', track);
app.use('/api/offers', offers);
app.use('/api/admin/offers', adminOffers);
app.use('/api/admin', admin);
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.status ? 'Bad request' : 'Server error' });
});

// Serves the built website, so one HTTPS service runs everything.
app.use(express.static(fileURLToPath(new URL('../web/dist', import.meta.url)), {
  extensions: ['html'], // /admin and /shop work without .html
  setHeaders: (res, path) => res.set('Cache-Control',
    /[\\/]assets[\\/]/.test(path) ? 'public, max-age=31536000, immutable' : 'no-cache'),
}));

const port = Number(process.env.PORT) || 3000;
app.listen(port, () => console.log(`API on http://localhost:${port}`));
