import { pool, query } from './db.js';

// SAMPLE prices: change them here before running, or later in admin.html.
// file, category, name, brand, price (INR)
const rows = [
  ['01', 'desktops', 'RGB Gaming PC', 'Custom', 89999],
  ['02', 'desktops', 'OptiPlex Tower', 'Dell', 45999],
  ['03', 'desktops', 'Mac mini M4', 'Apple', 59900],
  ['04', 'desktops', 'All-in-One 27', 'Apple', 109999],
  ['05', 'desktops', 'Wood Front Tower', 'Custom', 74999],
  ['06', 'laptops', 'Silver Ultrabook', 'Generic', 54999],
  ['07', 'laptops', 'ROG Strix Gaming Laptop', 'Asus', 134999],
  ['08', 'laptops', '2-in-1 Convertible Laptop', 'HP', 67999],
  ['09', 'laptops', 'ThinkPad Business Laptop', 'Lenovo', 72999],
  ['10', 'laptops', 'Zenbook Duo', 'Asus', 149999],
  ['11', 'mobiles', 'iPhone 16 Pro', 'Apple', 119900],
  ['12', 'mobiles', 'Galaxy Z Fold', 'Samsung', 154999],
  ['13', 'mobiles', 'Galaxy Z Flip', 'Samsung', 99999],
  ['14', 'mobiles', 'Rugged Outdoor Phone', 'Generic', 24999],
  ['15', 'mobiles', 'Galaxy S24 Ultra', 'Samsung', 109999],
  ['16', 'accessories', 'WH-1000XM5 Headphones', 'Sony', 26990],
  ['17', 'accessories', 'MX Master Mouse', 'Logitech', 8999],
  ['18', 'accessories', 'Mechanical Keyboard', 'Keychron', 7999],
  ['19', 'accessories', '100W Charger', 'Anker', 4999],
  ['20', 'accessories', 'Smartwatch', 'Generic', 3999],
];

let added = 0;
for (const [n, category, name, brand, price] of rows) {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const r = await query(`INSERT INTO products (slug, name, brand, category, price_inr, image)
    VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT (slug) DO NOTHING RETURNING id`,
  [slug, name, brand, category, price, `/catalog/${n}.jpg`]);
  added += r.length;
}
console.log(`Added ${added} products.`);
await pool.end();
