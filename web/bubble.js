import { WHATSAPP_NUMBER } from './config.js';

// Floating contact button. Add the official icon as public/whatsapp.svg to show it here.
const style = document.createElement('style');
style.textContent = `#chat{display:none!important}
#wa{position:fixed;right:18px;bottom:92px;z-index:40;width:60px;height:60px;border-radius:50%;background:#25d366;display:grid;place-items:center;box-shadow:0 8px 24px #0005;cursor:pointer;border:0;padding:0;animation:wa 2s infinite}
#wa img,#wa svg{width:34px;height:34px}@keyframes wa{0%{box-shadow:0 0 0 0 #25d366aa}70%{box-shadow:0 0 0 16px #25d36600}100%{box-shadow:0 0 0 0 #25d36600}}
@media(prefers-reduced-motion:reduce){#wa{animation:none}}`;
document.head.append(style);
const ready = /^91\d{10}$/.test(WHATSAPP_NUMBER);
const bubble = document.createElement(ready ? 'a' : 'button');
bubble.id = 'wa';
bubble.title = 'Chat with us on WhatsApp';
bubble.setAttribute('aria-label', bubble.title);
bubble.innerHTML = '<svg viewBox="0 0 24 24" fill="#fff"><path d="M4 3h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H9l-5 4v-4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/></svg>';
const icon = new Image();
icon.alt = '';
icon.onload = () => bubble.replaceChildren(icon);
icon.src = '/whatsapp.svg';
if (ready) Object.assign(bubble, { href: `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent('Hello Sun-infotech, I have a question.')}`, target: '_blank', rel: 'noopener' });
else bubble.onclick = () => alert('The shop WhatsApp number is not set up yet.');
document.body.append(bubble);
