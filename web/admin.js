const $ = (id) => document.getElementById(id);
const [login, app, editor, list, message, box] = ['login', 'app', 'editor', 'list', 'message', 'box'].map($);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const say = (text) => { message.textContent = text; $('editor-note').textContent = text; setTimeout(() => { message.textContent = ''; }, 4000); };
const money = (n) => `\u20b9${n.toLocaleString('en-IN')}`;
let items = [], stats = { days: [], products: [], visits: 0 }, editing = null;

async function api(path, method = 'GET', body) {
  const file = body instanceof Blob;
  const res = await fetch(`/api/admin${path}`, { method, headers: { 'X-Admin': '1', ...(body && { 'Content-Type': file ? body.type : 'application/json' }) }, body: file ? body : body && JSON.stringify(body) }).catch(() => null);
  const data = await res?.json().catch(() => null);
  if (res?.status === 401 && path !== '/login') { login.hidden = false; app.hidden = true; box.close(); }
  if (!res?.ok) throw new Error(data?.error || 'The server is not reachable.');
  return data;
}
const run = async (action) => { try { await action(); } catch (e) { say(e.message); } };
const photos = (p) => { const all = JSON.parse(p?.images || '[]'); return all.length || !p?.image ? all : [p.image]; };
const seen = (name) => stats.products.find((v) => v.name === name)?.total ?? 0;

function dashboard() {
  const card = (label, value) => el('div', { className: 'card' }, label, el('b', { textContent: value }));
  const today = new Date().toISOString().slice(0, 10);
  $('kpis').replaceChildren(card('Total site visits', stats.visits), card('Visits today', stats.days.find((d) => d.day === today)?.total ?? 0),
    card('Product views', stats.products.reduce((a, v) => a + v.total, 0)), card('Products', items.length), card('Out of stock', items.filter((p) => !p.available).length));
  const max = Math.max(1, ...stats.days.map((d) => d.total));
  $('chart').replaceChildren(...stats.days.map((d) => { const bar = el('div', { title: `${d.day}: ${d.total}` }); bar.style.height = `${(d.total / max) * 100}%`; return bar; }));
  $('top').replaceChildren(...stats.products.slice(0, 8).map((v) => el('li', { textContent: `${v.name}: ${v.total} views` })));
}
function table() {
  const q = $('find').value.toLowerCase();
  list.replaceChildren(...items.filter((p) => `${p.name} ${p.brand} ${p.category}`.toLowerCase().includes(q)).map((p) => {
    const first = photos(p)[0];
    const remove = el('button', { className: 'danger', textContent: 'Delete', onclick: () => confirm(`Delete ${p.name}? This cannot be undone.`) && run(async () => { await api(`/products/${p.id}`, 'DELETE'); await load(); say('Deleted.'); }) });
    return el('tr', {}, ...[first ? el('img', { src: first, alt: '' }) : '-', el('span', {}, el('strong', { textContent: p.name }), el('br'), p.brand), p.category, money(p.price_inr), String(seen(p.name)),
      p.hidden ? 'Hidden' : p.available ? 'In stock' : 'Out of stock', el('span', {}, el('button', { textContent: 'Edit', onclick: () => edit(p) }), ' ', remove)].map((c) => el('td', {}, c)));
  }));
}
function gallery(p) {
  $('photos').replaceChildren(...photos(p).map((url, i) => el('figure', {}, el('img', { src: url, alt: `Picture ${i + 1}` }),
    el('button', { type: 'button', className: 'danger', textContent: 'Remove', onclick: () => run(async () => { gallery(await api(`/products/${p.id}/images`, 'DELETE', { url })); await load(); }) }))));
}
function edit(p) {
  editing = p?.id ?? null;
  editor.reset();
  $('heading').textContent = p ? `Edit ${p.name}` : 'Add a product';
  if (p) for (const key of ['name', 'brand', 'category', 'price_inr', 'description', 'specs']) editor.elements[key].value = p[key] ?? '';
  editor.elements.available.checked = p ? Boolean(p.available) : true;
  editor.elements.hidden.checked = Boolean(p?.hidden);
  $('editor-note').textContent = '';
  gallery(p);
  if (!box.open) box.showModal();
}
async function load() {
  [items, stats] = await Promise.all([api('/products'), api('/stats')]);
  login.hidden = true;
  app.hidden = false;
  dashboard();
  table();
}
login.onsubmit = (e) => { e.preventDefault(); run(async () => { await api('/login', 'POST', { username: login.elements.username.value, password: login.elements.password.value }); login.reset(); await load(); }); };
editor.onsubmit = (e) => {
  e.preventDefault();
  const f = editor.elements;
  run(async () => {
    const body = { name: f.name.value, brand: f.brand.value, category: f.category.value, price_inr: Number(f.price_inr.value), description: f.description.value, specs: f.specs.value, available: f.available.checked, hidden: f.hidden.checked };
    let item = await api(editing ? `/products/${editing}` : '/products', editing ? 'PUT' : 'POST', body);
    editing = item.id;
    for (const file of f.files.files) item = await api(`/products/${item.id}/images`, 'POST', file);
    f.files.value = '';
    await load();
    gallery(item);
    say('Saved.');
  });
};
$('add').onclick = () => edit();
$('cancel').onclick = () => box.close();
$('find').oninput = table;
$('logout').onclick = () => run(async () => { await api('/logout', 'POST'); location.reload(); });
for (const tab of document.querySelectorAll('[data-tab]')) tab.onclick = () => {
  for (const t of document.querySelectorAll('[data-tab]')) { t.classList.toggle('on', t === tab); $(t.dataset.tab).hidden = t !== tab; }
};
load().catch(() => { login.hidden = false; });
