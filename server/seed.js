import { pool, query } from './db.js';

// All names are made up. Each row: name, brand, price (INR), quantity (0 = ask), description.
const data = {
  mobiles: [
    ['Nova Lite 5G', 'Kaviro', 11999, 25, '6.5 inch display, 6 GB RAM, 128 GB storage.'],
    ['Nova Plus 5G', 'Kaviro', 18499, 18, '6.7 inch AMOLED, 8 GB RAM, 128 GB storage.'],
    ['Orbit S2', 'Zentra', 29999, 12, '120 Hz AMOLED, 8 GB RAM, 256 GB storage.'],
    ['Orbit S2 Pro', 'Zentra', 46999, 7, 'Triple camera, 12 GB RAM, 256 GB storage.'],
    ['SlateGo 8', 'Mirexa', 9999, 15, '8 inch screen, 4 GB RAM, Wi-Fi.'],
    ['SlateGo 11', 'Mirexa', 17999, 10, '11 inch 2K screen, 6 GB RAM, Wi-Fi.'],
    ['Canvas Tab', 'Zentra', 28499, 8, '11 inch tablet with pen, 8 GB RAM.'],
    ['Canvas Tab Max', 'Zentra', 41999, 4, '12.9 inch screen, 12 GB RAM, 5G.']],
  desktops: [
    ['AirBook 14', 'Veltron', 38990, 9, '14 inch, 8 GB RAM, 512 GB SSD.'],
    ['AirBook 15', 'Veltron', 52990, 8, '15.6 inch, 16 GB RAM, 512 GB SSD.'],
    ['ProBook X', 'Quanor', 74990, 5, '14 inch 2.8K, 16 GB RAM, 1 TB SSD.'],
    ['Raptor 16', 'Quanor', 104990, 3, '16 inch gaming laptop, 16 GB RAM, dedicated graphics.'],
    ['DeskMate Mini', 'Veltron', 27990, 6, 'Compact office PC, 8 GB RAM, 512 GB SSD.'],
    ['DeskMate All-in-One', 'Veltron', 46990, 4, '24 inch all-in-one, 16 GB RAM.'],
    ['Cobalt Gaming Tower', 'Quanor', 82990, 3, 'Blue fans, 16 GB RAM, 1 TB SSD, dedicated graphics.'],
    ['Cobalt Creator Tower', 'Quanor', 134990, 2, '32 GB RAM, 2 TB SSD, for video editing.']],
  accessories: [
    ['Pulse Buds', 'Sonvia', 1499, 60, 'Wireless earbuds with charging case.'],
    ['Pulse Over-Ear', 'Sonvia', 3999, 30, 'Wireless headphones with noise cancelling.'],
    ['Boomlet Speaker', 'Sonvia', 2499, 35, 'Portable Bluetooth speaker.'],
    ['Studio Pair', 'Aurelon', 8999, 10, 'Powered bookshelf speakers, set of two.'],
    ['KeyLite Wired', 'Tactix', 599, 80, 'Full-size USB keyboard.'],
    ['KeyLite Wireless Combo', 'Tactix', 1299, 45, 'Wireless keyboard and mouse.'],
    ['Tactix Mech 75', 'Tactix', 3499, 20, 'Compact mechanical keyboard, backlit.'],
    ['Tactix Mech Pro', 'Tactix', 6999, 0, 'Hot-swap mechanical keyboard.']],
};

// Safe to run again: existing products are left as they are.
let added = 0;
for (const [category, rows] of Object.entries(data)) {
  for (const [name, brand, price, stock, description] of rows) {
    const inserted = await query(`INSERT INTO products (slug, name, brand, category, description, price_inr, available)
      VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (slug) DO NOTHING RETURNING id`,
    [name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), name, brand, category, description, price, stock > 0 ? 1 : 0]);
    added += inserted.length;
  }
}
console.log(`Added ${added} products.`);
await pool.end();
