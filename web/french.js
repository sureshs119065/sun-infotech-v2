import * as THREE from 'three';

const NAMES = ['RGB Gaming PC', 'OptiPlex Tower', 'Mac mini M4', 'All-in-One 27', 'Wood Front Tower', 'Silver Ultrabook', 'ROG Strix', '2-in-1 Laptop', 'ThinkPad', 'Zenbook Duo', 'iPhone 16 Pro', 'Galaxy Z Fold', 'Galaxy Z Flip', 'Rugged Phone', 'Galaxy S24 Ultra', 'Sony WH-1000XM5', 'MX Master', 'Keychron Keyboard', 'Anker 100W', 'Smartwatch'];
const ROWS = [[11, -1, -1.4, 'HS_phones'], [16, -1, -7.2, 'HS_audio'], [6, 1, -1.4, 'HS_laptops'], [1, 1, -6, 'HS_desktops']];

const canvas2d = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const texture = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };

// Clears the white studio background, starting from the edges so white parts of a product stay.
export function cutout(img) {
  const [c, g] = canvas2d(img.width, img.height);
  g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), p = d.data, w = c.width, todo = [];
  for (let x = 0; x < w; x++) todo.push(x, (c.height - 1) * w + x);
  for (let y = 0; y < c.height; y++) todo.push(y * w, y * w + w - 1);
  const seen = new Uint8Array(w * c.height);
  while (todo.length) {
    const i = todo.pop();
    if (i < 0 || i >= seen.length || seen[i]) continue;
    seen[i] = 1;
    if (Math.min(p[i * 4], p[i * 4 + 1], p[i * 4 + 2]) < 232) continue;
    p[i * 4 + 3] = 0;
    if (i % w) todo.push(i - 1);
    if (i % w < w - 1) todo.push(i + 1);
    todo.push(i - w, i + w);
  }
  g.putImageData(d, 0, 0);
  return c;
}

export function addFrench({ scene, camera, canvas }) {
  const mat = (color, roughness = 0.6, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const glow = (color, extra) => new THREE.MeshBasicMaterial({ color, ...extra });
  const gold = mat('#d4af55', 0.3, 0.7), cream = mat('#f3ead8'), warm = glow('#ffe2a8');
  const add = (geo, m, x, y, z, ry = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.y = ry; scene.add(o); return o; };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const sign = (text, x, y, z, ry) => {
    const [c, g] = canvas2d(1024, 160);
    g.font = 'italic 600 80px Georgia, serif'; g.textAlign = 'center'; g.shadowColor = '#3aa0ff'; g.shadowBlur = 24; g.fillStyle = '#1d3d73'; g.fillText(text, 512, 105);
    add(new THREE.PlaneGeometry(2.6, 0.4), glow('#ffffff', { map: texture(c), transparent: true }), x, y, z, ry);
  };

  // French panelling: cream wainscot, gold mouldings, brass sconces
  for (const s of [-1, 1]) {
    const x = s * 4.88, face = -s * Math.PI / 2;
    add(box(0.03, 0.95, 11), cream, x, 0.48, -5.9);
    add(box(0.05, 0.05, 11), gold, x, 0.98, -5.9);
    add(box(0.14, 0.14, 11), cream, x, 2.98, -5.9);
    add(box(0.16, 0.03, 11), gold, x, 2.9, -5.9);
    for (let z = -1.2; z > -11; z -= 1.6) {
      for (const [h, w, y, dz] of [[0.03, 1.15, 0.8, 0], [0.03, 1.15, 0.18, 0], [0.65, 0.03, 0.49, 0.57], [0.65, 0.03, 0.49, -0.57]]) add(box(0.02, h, w), gold, x - s * 0.02, y, z + dz);
      const lx = s * 4.76, lz = z - 0.8;
      add(box(0.12, 0.03, 0.03), gold, s * 4.82, 2.35, lz);
      for (const k of [-0.09, 0.09]) { add(new THREE.CylinderGeometry(0.015, 0.015, 0.12, 8), gold, lx, 2.41, lz + k); add(new THREE.CylinderGeometry(0.04, 0.06, 0.1, 12), warm, lx, 2.52, lz + k); }
    }
    sign(s < 0 ? 'Mobiles & Accessoires' : 'Ordinateurs & Portables', s * 4.78, 2.66, -4, face);
  }
  // Crystal chandeliers
  for (const z of [-3, -7.8]) {
    add(box(0.02, 0.4, 0.02), gold, 0, 3, z);
    for (const [rad, y] of [[0.45, 2.72], [0.25, 2.58]]) {
      add(new THREE.TorusGeometry(rad, 0.018, 8, 40), gold, 0, y, z).rotation.x = Math.PI / 2;
      for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; add(new THREE.OctahedronGeometry(0.035), warm, Math.cos(a) * rad, y - 0.08, z + Math.sin(a) * rad); }
    }
  }

  // Floating products on lit stands
  const items = [], loader = new THREE.ImageLoader();
  ROWS.forEach(([first, side, start, click]) => {
    for (let i = 0; i < 5; i++) {
      const no = first + i, x = side * 3.95, z = start - i * 0.85;
      add(new THREE.CylinderGeometry(0.27, 0.3, 0.05, 40), mat('#c9ced6', 0.25, 0.8), x, 1.18, z);
      add(new THREE.CylinderGeometry(0.23, 0.23, 0.012, 40), glow('#bfe9ff'), x, 1.212, z);
      add(new THREE.CylinderGeometry(0.29, 0.2, 0.28, 32, 1, true), glow('#8fd4ff', { transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false }), x, 1.36, z);
      add(new THREE.CylinderGeometry(0.015, 0.015, 1.16, 8), gold, x, 0.58, z);
      const [c, g] = canvas2d(256, 64);
      g.fillStyle = '#10203c'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#fff'; g.font = '600 24px sans-serif'; g.textAlign = 'center'; g.fillText(NAMES[no - 1], 128, 41, 244);
      add(new THREE.PlaneGeometry(0.44, 0.11), glow('#ffffff', { map: texture(c) }), x - side * 0.31, 1.15, z, -side * Math.PI / 2);
      loader.load(`/catalog/${String(no).padStart(2, '0')}.jpg`, (img) => {
        const cut = cutout(img);
        const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture(cut), transparent: true, alphaTest: 0.05 }));
        const h = 0.82;
        sprite.scale.set(h * cut.width / cut.height, h, 1);
        sprite.userData.no = no;
        sprite.position.set(x, 1.64, z);
        sprite.onBeforeRender = () => { sprite.position.y = 1.64 + Math.sin(performance.now() / 700 + no) * 0.04; };
        scene.add(sprite); items.push(sprite);
      }, undefined, () => console.error('Missing product photo', no));
    }
  });

  const ray = new THREE.Raycaster();
  let down = null;
  canvas.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    const b = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), camera);
    const hit = ray.intersectObjects(items)[0];
    
  });
}
