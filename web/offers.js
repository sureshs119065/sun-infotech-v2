// The festival banner for the 2D shop and the 3D store.
const GREETING = { active: true, title: 'Merry Christmas & Happy New Year', message: 'Ask us about our festive offers', ends: '' };

export async function getOffer() {
  const res = await fetch('/api/offers').catch(() => null);
  const offer = res?.ok ? await res.json().catch(() => null) : GREETING; // server off: a greeting only
  const today = new Date().toLocaleDateString('en-CA');
  return offer?.active && (!offer.ends || offer.ends >= today) ? offer : null;
}

export function banner(offer, floating) {
  const bar = document.createElement('div');
  bar.textContent = `\u2728 ${offer.title} \u2728  ${offer.message}${offer.ends ? ` (until ${offer.ends.split('-').reverse().join('-')})` : ''}`;
  bar.style.cssText = `text-align:center;padding:10px 44px;color:#fff3c4;font:700 16px Georgia,serif;background:linear-gradient(90deg,#8e1b1b,#d9481f,#e7a312,#d9481f,#8e1b1b);background-size:200% 100%;border-bottom:3px solid #ffd45a;box-shadow:0 4px 16px #0004;${floating ? 'position:fixed;left:50%;top:10px;transform:translateX(-50%);z-index:15;width:max-content;max-width:64vw;border-radius:999px' : 'margin:8px 10px;border-radius:14px'}`;
  bar.animate([{ backgroundPosition: '0 0' }, { backgroundPosition: '200% 0' }], { duration: 8000, iterations: Infinity });
  return bar;
}
