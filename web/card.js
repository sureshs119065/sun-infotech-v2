import { track } from './track.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { WHATSAPP_NUMBER } from './config.js';

const LAPTOP = 'Display: 14" 2.8K|Processor: Core Ultra 7|Memory: 16 GB|Storage: 1 TB SSD|Battery: up to 12 hours';
const PHONE = 'Display: 6.7" AMOLED 120 Hz|Camera: 50 MP triple|Memory: 12 GB|Storage: 256 GB|Battery: 4500 mAh';
const PC = 'Processor: 8-core|Memory: 16 GB|Storage: 1 TB SSD|Graphics: 8 GB|Ports: USB-C, HDMI';
// name | demo price | demo specs | what the guide says (in the order of the photos 01-20)
const P = [
  ['RGB Gaming PC', 89999, PC, 'para juegos y video, with cool lighting'], ['OptiPlex Tower', 45999, PC, 'a dependable office desktop'],
  ['Mac mini M4', 59900, PC, 'tiny on the desk, quick for creative work'], ['All-in-One 27', 109999, PC, 'screen and computer in one'],
  ['Wood Front Tower', 74999, PC, 'quiet, with a warm wooden front'], ['Silver Ultrabook', 54999, LAPTOP, 'light enough for college every day'],
  ['ROG Strix', 134999, LAPTOP, 'made for gaming and heavy work'], ['2-in-1 Laptop', 67999, LAPTOP, 'folds into a tablet for notes'],
  ['ThinkPad', 72999, LAPTOP, 'a sturdy business laptop'], ['Zenbook Duo', 149999, LAPTOP, 'two screens for multitasking'],
  ['iPhone 16 Pro', 119900, PHONE, 'excellent for photos and video'], ['Galaxy Z Fold', 154999, PHONE, 'opens into a small tablet'],
  ['Galaxy Z Flip', 99999, PHONE, 'folds small for any pocket'], ['Rugged Phone', 24999, PHONE, 'built for outdoor work'],
  ['Galaxy S24 Ultra', 109999, PHONE, 'a big screen and strong camera'], ['Sony WH-1000XM5', 26990, 'Type: over-ear|Noise cancelling: yes|Battery: up to 30 hours', 'calm listening with noise cancelling'],
  ['MX Master', 8999, 'Connection: Bluetooth|Buttons: 7|Charging: USB-C', 'comfortable for long work'], ['Keychron Keyboard', 7999, 'Layout: 75%|Switches: mechanical|Connection: wired and Bluetooth', 'a satisfying typing feel'],
  ['Anker 100W', 4999, 'Output: 100 W|Ports: 3 USB-C, 1 USB-A', 'charges a laptop and phone together'], ['Smartwatch', 3999, 'Display: 1.8"|Tracking: heart rate, steps|Battery: 5 days', 'handy for fitness and alerts'],
];

export function addCard({ scene, camera, canvas }) {
  const style = document.createElement('style');
  style.textContent = `#pc{position:fixed;inset:0;margin:auto;width:min(94vw,860px);height:max-content;max-height:94vh;overflow:auto;padding:0;border:4px solid #d9a520;border-radius:120px 120px 18px 18px;background:#fbf3e1;color:#2b1a10;font-family:Georgia,serif}
#pc::backdrop{background:#0008}#pc header{background:#a8322a;color:#ffe9b8;text-align:center;padding:22px 16px 12px;border-bottom:8px double #1d4e9e}
#pc .g{display:flex;flex-wrap:wrap;gap:18px;padding:18px}#pc .c{flex:1 1 300px}#pc .f{background:#fff;border:6px solid #1d4e9e;border-radius:50% 50% 10px 10px/30% 30% 10px 10px;padding:26px;perspective:700px}
#pc .f img{width:100%;height:240px;object-fit:contain;transition:transform .1s}#pc li{display:flex;justify-content:space-between;gap:12px;border-bottom:1px dashed #c4602f;padding:7px 0}#pc ul{padding:0;margin:8px 0}
#pc .n{display:flex;gap:10px;align-items:center;margin-top:10px}#pc .n canvas{width:110px;height:140px;flex:none}#pc .s{background:#fff;border:2px solid #a8322a;border-radius:14px;padding:10px;font-size:15px}
#pc button,#pc a{background:#1d4e9e;color:#fff;border:0;border-radius:20px;padding:10px 16px;margin:4px;cursor:pointer;text-decoration:none;font:600 14px Georgia}`;
  document.head.append(style);
  const d = document.createElement('dialog'); d.id = 'pc';
  d.innerHTML = '<header><h2></h2><small>La Tienda Sun-infotech</small></header><div class="g"><div class="c"><div class="f"><img alt="Product photo"></div><div class="n"><canvas></canvas><div class="s"></div></div></div><div class="c"><h2 class="p"></h2><b>Demo price and specifications</b><ul></ul><button class="l">Listen</button><a target="_blank" rel="noopener">Book on WhatsApp</a><button class="x">Close</button></div></div>';
  document.body.append(d);
  const $ = (s) => d.querySelector(s), img = $('img');
  img.onpointermove = (e) => { const b = img.getBoundingClientRect(); img.style.transform = `rotateY(${((e.clientX - b.left) / b.width - 0.5) * 40}deg) scale(1.08)`; };
  img.onpointerleave = () => { img.style.transform = ''; };
  d.onwheel = (e) => e.stopPropagation();

  // The guide: the shop's human model in a small window
  const renderer = new THREE.WebGLRenderer({ canvas: $('canvas'), alpha: true, antialias: true });
  renderer.setSize(110, 140, false);
  const stage = new THREE.Scene(), eye = new THREE.PerspectiveCamera(30, 110 / 140, 0.1, 10);
  eye.position.set(0, 1.4, 1.9);
  stage.add(new THREE.HemisphereLight(0xffffff, 0x886655, 3));
  let head, rest;
  new GLTFLoader().load(`${import.meta.env.BASE_URL}models/npc_hostess.glb`, (f) => {
    f.scene.traverse((o) => { if (o.isMesh && o.material.transparent) Object.assign(o.material, { transparent: false, alphaTest: 0.4 }); });
    stage.add(f.scene); head = f.scene.getObjectByName('head'); rest = head.rotation.clone();
  });

  let text = '';
  $('.x').onclick = () => d.close();
  $('.l').onclick = () => { speechSynthesis.cancel(); speechSynthesis.speak(Object.assign(new SpeechSynthesisUtterance(text), { lang: 'en-IN' })); };
  d.onclose = () => { speechSynthesis.cancel(); renderer.setAnimationLoop(null); document.documentElement.classList.remove('locked'); };

  function open(no) {
    const [name, price, specs, about] = P[no - 1], money = `\u20b9${price.toLocaleString('en-IN')}`;
    text = `\u00a1Hola! This is the ${name}: ${about}. Ask us to see it in your hands.`;
    $('h2').textContent = name; $('.p').textContent = money; $('.s').textContent = text;
    img.src = `/catalog/${String(no).padStart(2, '0')}.jpg`;
    $('ul').replaceChildren(...specs.split('|').map((line) => {
      const li = document.createElement('li');
      for (const part of line.split(': ')) li.append(Object.assign(document.createElement('span'), { textContent: part }));
      return li;
    }));
    const a = $('a'); a.hidden = WHATSAPP_NUMBER.includes('X');
    a.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(`I am interested in the ${name}`)}`;
    track(name); d.showModal(); document.documentElement.classList.add('locked');
    renderer.setAnimationLoop((t) => { if (head) head.rotation.set(rest.x + Math.sin(t / 300) * 0.04, rest.y + Math.sin(t / 900) * 0.2, rest.z); renderer.render(stage, eye); });
  }

  // Product photos in the room open this card, ahead of the older display taps.
  const ray = new THREE.Raycaster();
  let down = null, swallow = false;
  addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; swallow = false; }, true);
  addEventListener('pointerup', (e) => {
    if (e.target !== canvas || !down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    const b = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), camera);
    const hit = ray.intersectObjects(scene.children.filter((o) => o.userData.no), true)[0];
    let item = hit?.object;
    while (item && !item.userData.no) item = item.parent;
    if (item) { e.stopPropagation(); swallow = true; open(item.userData.no); }
  }, true);
  addEventListener('click', (e) => { if (swallow) { e.stopPropagation(); swallow = false; } }, true);
}
