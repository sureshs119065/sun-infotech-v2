import { WHATSAPP_NUMBER, SHOP } from './config.js';

const CATEGORIES = { mobiles: 'Mobiles', laptops: 'Laptops', desktops: 'Desktops', accessories: 'Accessories' };
const CLICKS = { HS_phones: 'mobiles', HS_tablets: 'mobiles', HS_desktops: 'desktops', HS_laptops: 'laptops', HS_audio: 'accessories', HS_keyboards: 'accessories' };
const ready = /^91\d{10}$/.test(WHATSAPP_NUMBER);
const whatsapp = (message) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

// Small DOM helper. Text is always inserted as text, never as HTML.
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter(Boolean));
  return node;
}
const button = (text, onclick, props = {}) => el('button', { type: 'button', textContent: text, onclick, ...props });

// Demo list, used when the product server is not running.
const DEMO = 'RGB Gaming PC:89999|OptiPlex Tower:45999|Mac mini M4:59900|All-in-One 27:109999|Wood Front Tower:74999|Silver Ultrabook:54999|ROG Strix:134999|2-in-1 Laptop:67999|ThinkPad:72999|Zenbook Duo:149999|iPhone 16 Pro:119900|Galaxy Z Fold:154999|Galaxy Z Flip:99999|Rugged Phone:24999|Galaxy S24 Ultra:109999|Sony WH-1000XM5:26990|MX Master:8999|Keychron Keyboard:7999|Anker 100W Charger:4999|Smartwatch:3999'
  .split('|').map((line, i) => { const [name, price] = line.split(':'); return { id: i + 1, name, price_inr: Number(price), category: ['desktops', 'laptops', 'mobiles', 'accessories'][Math.floor(i / 5)], brand: 'Demo item', description: 'Demo price. Please confirm with the shop.', image: `/catalog/${String(i + 1).padStart(2, '0')}.jpg`, available: false }; });
function offline(q) {
  const category = q.get('category'), text = (q.get('q') || '').toLowerCase();
  return { items: DEMO.filter((p) => (!category || p.category === category) && p.name.toLowerCase().includes(text)) };
}

async function api(path) {
  const res = await fetch(`/api${path}`).catch(() => null);
  const data = await res?.json().catch(() => null);
  if ((!res?.ok || !data) && path.startsWith('/products?')) return offline(new URLSearchParams(path.split('?')[1]));
  if (!res?.ok || !data) throw new Error(data?.error || 'The shop is not reachable. Try again shortly.');
  return data;
}

const title = el('h2', { id: 'panel-title' });
const body = el('div', { className: 'body' });
const panel = el('dialog', { id: 'panel' },
  el('header', {}, title, button('Close', () => panel.close())), body);
panel.setAttribute('aria-labelledby', 'panel-title');
panel.addEventListener('close', () => { document.documentElement.classList.remove('locked'); view += 1; });

document.body.append(el('div', { id: 'shopbar' }, button('Catalogue', () => showList('')), button('Visit us', () => showShop())), panel);
document.body.append(ready
  ? el('a', { id: 'chat', href: whatsapp('Hello Sun-infotech, I have a question.'), target: '_blank', rel: 'noopener', textContent: 'WhatsApp us' })
  : button('WhatsApp us', () => showShop(), { id: 'chat' }));

let view = 0; // lets a slow reply be ignored after the person has moved on
function open(heading, ...content) {
  view += 1;
  title.textContent = heading;
  body.replaceChildren(...content.filter(Boolean));
  body.scrollTop = 0;
  if (!panel.open) { panel.showModal(); document.documentElement.classList.add('locked'); }
  return view;
}
const note = (text) => el('p', { textContent: text, role: 'status' });

function showList(category, query = '') {
  const list = el('ul', { className: 'list' });
  const status = note('Loading products');
  const search = el('input', { type: 'search', value: query, placeholder: 'Search products', ariaLabel: 'Search products', maxLength: 60 });
  const chips = el('nav', { className: 'chips' },
    ...[['', 'All'], ...Object.entries(CATEGORIES)].map(([id, label]) =>
      button(label, () => showList(id, search.value), { ariaPressed: String(id === category) })),
    button('Repairs', showRepair));
  open(CATEGORIES[category] || 'Catalogue', search, chips, status, list);

  let latest = 0, timer;
  async function load() {
    const request = ++latest;
    try {
      const { items } = await api(`/products?${new URLSearchParams({ category, q: search.value.trim(), limit: 48 })}`);
      if (request !== latest) return;
      status.textContent = items.length ? '' : 'No products match. Try another word or category.';
      list.replaceChildren(...items.map((p) => el('li', {},
        button('', () => showProduct(p, () => showList(category, search.value)), { className: 'row' }))));
      items.forEach((p, i) => list.children[i].firstChild.append(
        el('span', { textContent: p.name }), el('strong', { textContent: rupees.format(p.price_inr) })));
    } catch (e) { if (request === latest) { status.textContent = e.message; list.replaceChildren(); } }
  }
  search.oninput = () => { clearTimeout(timer); timer = setTimeout(load, 250); };
  load();
}

function showProduct(p, back) {
  const message = `Hello Sun-infotech, I would like to book: ${p.name}\nPrice shown: ${rupees.format(p.price_inr)}\nProduct ID: ${p.id}`;
  open(p.name, button('Back', back),
    p.image && el('img', { src: p.image, alt: p.name }),
    note(`${p.brand}, ${CATEGORIES[p.category]}`), el('p', { textContent: p.description }),
    el('p', { className: 'price', textContent: rupees.format(p.price_inr) }),
    el('p', { textContent: p.available ? 'Available' : 'Ask for availability' }),
    ready ? el('a', { className: 'primary', href: whatsapp(message), target: '_blank', rel: 'noopener', textContent: 'Book on WhatsApp' })
      : note('WhatsApp booking is not set up yet.'),
    note('The shop confirms price and availability on WhatsApp.'));
}

function showRepair() {
  const field = (label, control) => el('label', {}, label, control);
  const form = el('form', {},
    field('Device', el('select', { name: 'device' }, el('option', { textContent: 'Mobile' }), el('option', { textContent: 'Desktop' }))),
    field('Model', el('input', { name: 'model', required: true, maxLength: 60 })),
    field('What is wrong?', el('textarea', { name: 'problem', required: true, maxLength: 500, rows: 4 })),
    ready ? el('button', { className: 'primary', textContent: 'Ask on WhatsApp' }) : note('WhatsApp is not set up yet.'));
  form.onsubmit = (event) => {
    event.preventDefault();
    if (!ready) return;
    const data = new FormData(form);
    window.open(whatsapp(`Hello Sun-infotech, I need a repair.\nDevice: ${data.get('device')}\nModel: ${data.get('model')}\nProblem: ${data.get('problem')}`), '_blank', 'noopener');
  };
  open('Ask about a repair', form);
}

function showShop() {
  const link = (text, href) => el('a', { href, textContent: text, target: '_blank', rel: 'noopener' });
  const row = (label, value) => value && el('p', {}, el('strong', { textContent: `${label}: ` }), value);
  const empty = !Object.values(SHOP).some(Boolean);
  open('Visit us',
    row('Address', SHOP.address), row('Opening hours', SHOP.hours),
    row('Phone', SHOP.phone && el('a', { href: `tel:${SHOP.phone.replace(/[^+\d]/g, '')}`, textContent: SHOP.phone })),
    SHOP.mapUrl.startsWith('https://') && link('Open in maps', SHOP.mapUrl),
    empty && note('Shop details will be added soon.'),
    el('p', { textContent: 'We repair mobiles and desktops.' }),
    button('Ask about a repair', showRepair, { className: 'primary' }),
    ready ? link('Message us on WhatsApp', whatsapp('Hello Sun-infotech, I have a question.')) : note('WhatsApp is not set up yet.'),
    note('A booking made on WhatsApp is confirmed only when the shop replies.'));
}

window.addEventListener('category', (e) => {
  if (e.detail === 'HS_repair') showRepair(); else if (CLICKS[e.detail]) showList(CLICKS[e.detail]);
});
