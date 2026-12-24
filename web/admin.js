const $ = (id) => document.getElementById(id);
const [login, app, editor, list, message] = ['login', 'app', 'editor', 'list', 'message'].map($);
const say = (text) => { message.textContent = text; };
let editing = null; // id of the product being edited, or null for a new one

async function api(path, method = 'GET', body) {
  const file = body instanceof Blob;
  const res = await fetch(`/api/admin${path}`, {
    method,
    headers: { 'X-Admin': '1', ...(body && { 'Content-Type': file ? body.type : 'application/json' }) },
    body: file ? body : body && JSON.stringify(body),
  }).catch(() => null);
  const data = await res?.json().catch(() => null);
  if (res?.status === 401 && path !== '/login') showLogin();
  if (!res?.ok) throw new Error(data?.error || 'The server is not reachable.');
  return data;
}

// Runs one action and shows any error. The button is disabled meanwhile.
async function run(control, action) {
  if (control) control.disabled = true;
  try { await action(); } catch (e) { say(e.message); }
  if (control) control.disabled = false;
}

function showLogin() { login.hidden = false; app.hidden = true; }

function edit(p) {
  editing = p?.id ?? null;
  editor.reset();
  $('heading').textContent = p ? `Edit ${p.name}` : 'Add a product';
  for (const key of ['name', 'brand', 'category', 'price_inr', 'description']) if (p) editor.elements[key].value = p[key];
  editor.elements.available.checked = p ? Boolean(p.available) : true;
  editor.elements.hidden.checked = Boolean(p?.hidden);
  editor.hidden = false;
  editor.scrollIntoView();
}

async function load() {
  const items = await api('/products');
  login.hidden = true;
  app.hidden = false;
  list.replaceChildren(...items.map((p) => {
    const row = document.createElement('li');
    const text = document.createElement('span');
    text.textContent = `${p.name}, ₹${p.price_inr.toLocaleString('en-IN')}${p.available ? '' : ' (ask)'}${p.hidden ? ' (hidden)' : ''}`;
    const change = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Edit', onclick: () => edit(p) });
    const remove = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Delete' });
    remove.onclick = () => {
      if (!confirm(`Delete ${p.name}? This cannot be undone.`)) return;
      run(remove, async () => { await api(`/products/${p.id}`, 'DELETE'); editor.hidden = true; await load(); say('Deleted.'); });
    };
    row.append(text, change, remove);
    return row;
  }));
}

login.onsubmit = (event) => {
  event.preventDefault();
  run(event.submitter, async () => {
    await api('/login', 'POST', Object.fromEntries(new FormData(login)));
    login.reset();
    say('');
    await load();
  });
};

editor.onsubmit = (event) => {
  event.preventDefault();
  run(event.submitter, async () => {
    const f = editor.elements;
    const image = f.image.files[0];
    if (image && (image.size > 2 * 1024 * 1024 || !['image/jpeg', 'image/png', 'image/webp'].includes(image.type))) {
      throw new Error('Use a JPG, PNG or WebP image up to 2 MB.');
    }
    const product = {
      name: f.name.value, brand: f.brand.value, category: f.category.value, description: f.description.value,
      price_inr: Number(f.price_inr.value), available: f.available.checked, hidden: f.hidden.checked,
    };
    const saved = await api(editing ? `/products/${editing}` : '/products', editing ? 'PUT' : 'POST', product);
    editing = saved.id; // a retry after a failed picture must not add a second product
    if (image) await api(`/products/${saved.id}/image`, 'PUT', image);
    editor.hidden = true;
    await load();
    say('Saved.');
  });
};

$('add').onclick = () => edit(null);
$('cancel').onclick = () => { editor.hidden = true; };
$('logout').onclick = () => run($('logout'), async () => { await api('/logout', 'POST'); showLogin(); say('Logged out.'); });

run(null, load);
