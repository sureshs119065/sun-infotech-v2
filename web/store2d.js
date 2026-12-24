import './bubble.js';
import { track, visit } from './track.js';
import { getOffer, banner } from './offers.js';
import { WHATSAPP_NUMBER } from './config.js';

// Shown until a product has a picture.
const blank = (p) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 160"><rect width="200" height="160" fill="#eef1f8"/><text x="100" y="78" font-family="sans-serif" font-size="18" fill="#24478f" text-anchor="middle">${p.category}</text><text x="100" y="102" font-family="sans-serif" font-size="12" fill="#6b7590" text-anchor="middle">Photo coming soon</text></svg>`)}`;

let P = [
  ['RGB Gaming PC', 89999], ['OptiPlex Tower', 45999], ['Mac mini M4', 59900], ['All-in-One 27', 109999], ['Wood Front Tower', 74999],
  ['Silver Ultrabook', 54999], ['ROG Strix', 134999], ['2-in-1 Laptop', 67999], ['ThinkPad', 72999], ['Zenbook Duo', 149999],
  ['iPhone 16 Pro', 119900], ['Galaxy Z Fold', 154999], ['Galaxy Z Flip', 99999], ['Rugged Phone', 24999], ['Galaxy S24 Ultra', 109999],
  ['Sony WH-1000XM5', 26990], ['MX Master', 8999], ['Keychron Keyboard', 7999], ['Anker 100W Charger', 4999], ['Smartwatch', 3999],
].map(([name, price], i) => ({ id: i, name, price, category: ['Desktops', 'Laptops', 'Mobiles', 'Accessories'][Math.floor(i / 5)], image: `/catalog/${String(i + 1).padStart(2, '0')}.jpg` }));

const $ = (s) => document.querySelector(s);
const money = (n) => `\u20b9${n.toLocaleString('en-IN')}`;
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
let category = 'All', cart = {};
try { cart = JSON.parse(localStorage.getItem('cart')) || {}; } catch { cart = {}; }

function change(id, by) {
  cart[id] = (cart[id] || 0) + by;
  if (cart[id] <= 0) delete cart[id];
  try { localStorage.setItem('cart', JSON.stringify(cart)); } catch { /* private mode */ }
  $('#cartBtn').textContent = `Cart (${Object.values(cart).reduce((a, b) => a + b, 0)})`;
}
function show(...kids) {
  const box = $('#box');
  box.replaceChildren(...kids, el('button', { textContent: 'Close', onclick: () => box.close() }));
  if (!box.open) box.showModal();
}
const details = (p) => (track(p.name), show(
  el('div', { className: 'row' }, ...(p.more || []).map((src) => el('img', { src, alt: p.name, style: 'width:70px;height:70px;cursor:pointer', onclick: (e) => { e.target.closest('dialog').querySelector('img.main').src = src; } }))),
  el('ul', {}, ...(p.specs || '').split('\n').filter(Boolean).map((line) => el('li', { textContent: line }))),el('img', { className: 'main', src: p.image || blank(p), alt: p.name }), el('h2', { textContent: p.name }), el('p', { className: 'price', textContent: money(p.price) }), el('p', { textContent: p.category }), el('button', { className: 'buy', textContent: 'Add to cart', onclick: () => change(p.id, 1) })));
function showCart() {
  const items = Object.entries(cart).map(([id, n]) => ({ ...P.find((p) => String(p.id) === id), n })).filter((p) => p.name);
  const total = items.reduce((sum, p) => sum + p.price * p.n, 0);
  const rows = items.map((p) => el('div', { className: 'row' }, el('span', { textContent: p.name }),
    el('span', {}, el('button', { textContent: '-', onclick: () => { change(p.id, -1); showCart(); } }), ` ${p.n} `, el('button', { textContent: '+', onclick: () => { change(p.id, 1); showCart(); } })),
    el('b', { textContent: money(p.price * p.n) })));
  const order = `I would like to order: ${items.map((p) => `${p.n} x ${p.name}`).join(', ')}. Total ${money(total)}`;
  const action = !items.length ? el('p', { textContent: 'Your cart is empty.' })
    : WHATSAPP_NUMBER.includes('X') ? el('p', { textContent: 'Add your WhatsApp number in config.js to take orders.' })
      : el('button', { className: 'buy', textContent: 'Order on WhatsApp', onclick: () => open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(order)}`) });
  show(el('h2', { textContent: 'Your cart' }), ...rows, el('p', { className: 'price', textContent: `Total ${money(total)}` }), action);
}
function draw() {
  const q = $('#q').value.trim().toLowerCase(), sort = $('#sort').value;
  const list = P.filter((p) => (category === 'All' || p.category === category) && p.name.toLowerCase().includes(q));
  if (sort) list.sort((a, b) => (sort === 'low' ? a.price - b.price : b.price - a.price));
  $('#grid').replaceChildren(...list.map((p) => el('article', { className: 'card' },
    el('img', { src: p.image || blank(p), alt: p.name, loading: 'lazy', onerror: (e) => { e.target.onerror = null; e.target.src = blank(p); }, onclick: () => details(p) }), el('small', { textContent: p.brand || p.category }), el('strong', { textContent: p.name }), el('span', { className: 'price', textContent: money(p.price) }),
    el('button', { className: 'buy', textContent: 'Add to cart', onclick: () => change(p.id, 1) }))));
  if (!list.length) $('#grid').textContent = 'No products found.';
  $('#cats').replaceChildren(...['All', 'Mobiles', 'Laptops', 'Desktops', 'Accessories'].map((c) => el('button', { textContent: c, className: c === category ? 'on' : '', onclick: () => { category = c; draw(); } })));
}
$('#q').oninput = draw; $('#sort').onchange = draw; $('#cartBtn').onclick = showCart;
change(0, 0); draw();
// Real products from the admin page replace the demo list.
fetch('/api/products?limit=48').then((r) => r.json()).then((data) => {
  if (!data.items?.length) return;
  P = data.items.map((p) => ({ id: p.id, name: p.name, price: p.price_inr, brand: p.brand, category: p.category[0].toUpperCase() + p.category.slice(1), image: p.image || '', specs: p.specs, more: JSON.parse(p.images || '[]') }));
  cart = {}; change(0, 0); draw();
}).catch(() => {});
visit();
getOffer().then((offer) => offer && document.querySelector('header').after(banner(offer, false)));
