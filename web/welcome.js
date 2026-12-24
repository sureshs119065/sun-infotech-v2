// The hostess welcomes visitors as they walk in: a drink first, then help with products and services.
const INFO = {
  Mobiles: 'Our mobiles are at the front left: iPhone, Galaxy foldables, rugged phones and more. Tap any phone to see its details.',
  Laptops: 'Laptops are on the right: ultrabooks for study, gaming machines, two in ones and business models. Tell us your budget and use.',
  Desktops: 'Desktops are further along on the right: gaming towers, office PCs, the Mac mini and all in one screens.',
  Accessories: 'Accessories are on the left wall: headphones, mice, keyboards, chargers and smartwatches.',
  'Service and repair': 'We do mobile and desktop service at the counter at the back. Describe the problem and our technician will check it.',
};

export function addWelcome({ camera }) {
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;left:50%;bottom:76px;transform:translateX(-50%);width:min(92vw,520px);z-index:30;background:#fbf3e1;color:#2b1a10;border:4px solid #d9a520;border-radius:22px;padding:14px 18px;font:16px Georgia,serif;text-align:center;display:none';
  const line = document.createElement('p'), row = document.createElement('div');
  box.append(line, row); document.body.append(box);
  const say = (text, choices) => {
    line.textContent = text;
    speechSynthesis.cancel();
    speechSynthesis.speak(Object.assign(new SpeechSynthesisUtterance(text), { lang: 'en-IN' }));
    row.replaceChildren(...choices.map(([label, go]) => {
      const b = document.createElement('button');
      b.textContent = label; b.onclick = go;
      b.style.cssText = 'background:#1d4e9e;color:#fff;border:0;border-radius:18px;padding:9px 14px;margin:4px;cursor:pointer';
      return b;
    }));
    box.style.display = 'block';
  };
  const close = () => { speechSynthesis.cancel(); box.style.display = 'none'; };
  const menu = (start) => say(start, [...Object.keys(INFO).map((k) => [k, () => say(INFO[k], [['Ask something else', () => menu('What else would you like to see, sir?')], ['Thank you', close]])]), ['Just looking', close]]);
  const drink = (name) => menu(name ? `Here is your ${name.toLowerCase()}, sir. What are you looking for today?` : 'No problem, sir. What are you looking for today?');
  const welcome = () => say('Welcome to Sun-infotech, sir! What would you like? First, may I offer you a drink?', [...['Coffee', 'Tea', 'Orange juice', 'Water'].map((n) => [n, () => drink(n)]), ['No thanks', () => drink()]]);
  let done = false;
  setInterval(() => {
    const inside = camera.position.z < -0.4 && camera.position.z > -5;
    if (inside && !done && !document.documentElement.classList.contains('locked')) { done = true; welcome(); }
    if (camera.position.z > 2) { done = false; close(); }
  }, 500);
}
