import * as THREE from 'three';
import { cutout } from './french.js';

const SCREENS = ['SIN_blue', 'SIN_teal', 'SIN_violet', 'SIN_orange'];

// Triangles of a mesh, with corners in room coordinates.
function triangles(mesh) {
  const g = mesh.geometry, pos = g.attributes.position, index = g.index ? Array.from(g.index.array) : [...Array(pos.count).keys()];
  const out = [];
  for (let i = 0; i < index.length; i += 3) {
    const ids = index.slice(i, i + 3);
    out.push({ ids, v: ids.map((k) => new THREE.Vector3().fromBufferAttribute(pos, k).applyMatrix4(mesh.matrixWorld)) });
  }
  return out;
}
// One box per connected shape.
function shapes(tris) {
  const up = new Map(), key = (v) => `${v.x.toFixed(3)},${v.y.toFixed(3)},${v.z.toFixed(3)}`;
  const find = (k) => { while (up.get(k) !== k) { up.set(k, up.get(up.get(k))); k = up.get(k); } return k; };
  for (const t of tris) for (const v of t.v) if (!up.has(key(v))) up.set(key(v), key(v));
  for (const t of tris) for (const v of t.v.slice(1)) up.set(find(key(v)), find(key(t.v[0])));
  const boxes = new Map();
  for (const t of tris) { const k = find(key(t.v[0])); if (!boxes.has(k)) boxes.set(k, new THREE.Box3()); t.v.forEach((v) => boxes.get(k).expandByPoint(v)); }
  return [...boxes.values()];
}

export function addReal({ scene }) {
  scene.updateMatrixWorld(true);
  const screens = [], bodies = [];
  scene.traverse((o) => {
    if (!o.isMesh) return;
    if (SCREENS.includes(o.material.name)) screens.push(o);
    if (['SIN_metal', 'SIN_dark'].includes(o.material.name)) bodies.push(o);
  });
  const found = screens.flatMap((m) => shapes(triangles(m))).filter((b) => b.max.z > -11 && b.max.z < -0.1);
  screens.forEach((m) => { m.visible = false; });

  // Remove the demo device bodies around each screen.
  const zones = found.map((b) => b.clone().expandByVector(new THREE.Vector3(0.34, 0.05, 0.34)));
  for (const mesh of bodies) {
    const keep = triangles(mesh).filter((t) => !zones.some((z) => z.min.y > 0.6 && t.v.every((v) => z.containsPoint(v))));
    mesh.geometry = mesh.geometry.clone();
    mesh.geometry.setIndex(keep.flatMap((t) => t.ids));
  }

  // Stand a real product photo where each demo device was.
  const loader = new THREE.ImageLoader(), placed = [], count = {};
  for (const b of found) {
    const c = b.getCenter(new THREE.Vector3());
    if (b.min.y > 1.35 || placed.some((p) => Math.hypot(p.x - c.x, p.z - c.z) < 0.45)) continue;
    placed.push(c);
    const first = c.x < 0 ? (c.z > -6 ? 11 : 16) : (c.z > -4.6 ? 6 : 1);
    count[first] = (count[first] || 0) + 1;
    const no = first + ((count[first] - 1) % 5), h = first === 6 || first === 1 ? 0.4 : 0.3, y = b.min.y;
    loader.load(`/catalog/${String(no).padStart(2, '0')}.jpg`, (img) => {
      const cut = cutout(img), map = new THREE.CanvasTexture(cut);
      map.colorSpace = THREE.SRGBColorSpace;
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, alphaTest: 0.05 }));
      sprite.center.set(0.5, 0);
      sprite.userData.no = no;
      sprite.scale.set(h * cut.width / cut.height, h, 1);
      sprite.position.set(c.x, y, c.z);
      scene.add(sprite);
    });
  }
}
