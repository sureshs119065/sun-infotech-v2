// Counts a visit (no name) or a product view. No personal data is sent.
export const track = (name = '') => fetch('/api/track', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name }) }).catch(() => {});
export function visit() {
  try { if (sessionStorage.getItem('seen')) return; sessionStorage.setItem('seen', '1'); } catch { /* private mode */ }
  track();
}
