const form = document.getElementById('offer'), note = document.getElementById('offer-note'), app = document.getElementById('app');

async function call(method, body) {
  const res = await fetch('/api/admin/offers', { method, headers: { 'X-Admin': '1', ...(body && { 'Content-Type': 'application/json' }) }, body: body && JSON.stringify(body) }).catch(() => null);
  const data = await res?.json().catch(() => null);
  if (!res?.ok) throw new Error(data?.error || 'The server is not reachable.');
  return data;
}
async function load() {
  if (app.hidden) return;
  try {
    const offer = await call('GET');
    for (const key of ['title', 'message', 'ends']) form.elements[key].value = offer[key];
    form.elements.active.checked = offer.active;
  } catch (e) { note.textContent = e.message; }
}
form.onsubmit = async (event) => {
  event.preventDefault();
  const f = form.elements;
  try {
    await call('PUT', { active: f.active.checked, title: f.title.value, message: f.message.value, ends: f.ends.value });
    note.textContent = 'Saved.';
  } catch (e) { note.textContent = e.message; }
};
new MutationObserver(load).observe(app, { attributes: true, attributeFilter: ['hidden'] });
load();
