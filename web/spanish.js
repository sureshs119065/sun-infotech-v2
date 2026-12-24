import * as THREE from 'three';

export function addSpanish({ scene }) {
  const root = new THREE.Group();
  const mat = (color, roughness = 0.8, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness, emissive: color, emissiveIntensity: 0.12 });
  const glow = (color) => new THREE.MeshBasicMaterial({ color });
  const iron = mat('#15130f', 0.5, 0.6), terra = mat('#b4532a'), wood = mat('#5a3418'), green = mat('#2f6b35'), warm = glow('#ffd28a');
  const add = (geo, m, x, y, z, ry = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.y = ry; root.add(o); return o; };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const ball = (s) => new THREE.SphereGeometry(s, 10, 8);
  const arch = (r, t) => new THREE.TorusGeometry(r, t, 8, 24, Math.PI);

  const pot = (x, y, z) => {
    add(new THREE.CylinderGeometry(0.2, 0.13, 0.34, 14), terra, x, y + 0.17, z);
    add(ball(0.22), green, x, y + 0.48, z);
    for (let i = 0; i < 6; i++) add(ball(0.055), mat(i % 2 ? '#e0234e' : '#f2a71b'), x + Math.cos(i) * 0.18, y + 0.55 + (i % 3) * 0.05, z + Math.sin(i) * 0.18);
  };
  const lantern = (x, y, z) => {
    add(box(0.2, 0.28, 0.2), warm, x, y, z);
    add(new THREE.ConeGeometry(0.2, 0.16, 4), iron, x, y + 0.22, z, Math.PI / 4);
    add(box(0.14, 0.05, 0.14), iron, x, y - 0.17, z);
  };
  const lamp = (x, z) => {
    add(new THREE.CylinderGeometry(0.045, 0.08, 3.1, 10), iron, x, 1.55, z);
    add(new THREE.CylinderGeometry(0.16, 0.2, 0.25, 10), iron, x, 0.12, z);
    for (const s of [-1, 1]) { add(arch(0.3, 0.025), iron, x + s * 0.3, 2.95, z); lantern(x + s * 0.6, 2.72, z); }
    const light = new THREE.PointLight(0xffc070, 6, 6); light.position.set(x, 2.8, z + 0.3); root.add(light);
  };
  const tiles = (x, y, z, w) => { // barrel-tile roof edge
    add(box(w, 0.12, 0.7), terra, x, y, z);
    for (let i = 0; i < w / 0.24; i++) add(new THREE.CylinderGeometry(0.1, 0.1, 0.8, 10), mat(i % 3 ? '#c4602f' : '#a84a24'), x - w / 2 + 0.12 + i * 0.24, y + 0.09, z).rotation.x = Math.PI / 2 + 0.12;
  };

  // Street
  for (const x of [-6, 6]) { lamp(x, 2.4); lamp(x, 6.5); }
  tiles(0, 4.45, 0.25, 11.2);
  for (const x of [-3.3, 3.3]) for (let i = 0; i < 12; i++) add(box(0.29, 0.05, 0.85), mat(i % 2 ? '#f4e3c1' : '#a8322a'), x - 1.6 + i * 0.29, 3.02, 0.55).rotation.x = 0.42;
  for (const x of [-5.1, -1.55, 1.55, 5.1]) { pot(x, 0, 0.55); lantern(x, 2.35, 0.35); }
  for (const [s, wall] of [[-1, '#f0dcb4'], [1, '#d99a45']]) {
    const x = s * 8.6;
    add(box(5.6, 5, 3), mat(wall), x, 2.5, -1.4);
    tiles(x, 5.1, 0.05, 5.8);
    for (const dx of [-1.6, 0, 1.6]) for (const y of [1.1, 3.4]) {
      add(box(0.75, 1, 0.05), warm, x + dx, y, 0.12);
      add(new THREE.CircleGeometry(0.375, 20, 0, Math.PI), warm, x + dx, y + 0.5, 0.145);
      add(arch(0.43, 0.06), terra, x + dx, y + 0.5, 0.15);
      for (const k of [-1, 1]) add(box(0.22, 1.05, 0.08), mat('#1f5c73'), x + dx + k * 0.52, y, 0.15);
    }
    add(box(4.8, 0.1, 0.55), wood, x, 2.7, 0.35);
    add(box(4.8, 0.06, 0.05), iron, x, 3.2, 0.6);
    for (let i = 0; i <= 24; i++) add(box(0.03, 0.5, 0.03), iron, x - 2.4 + i * 0.2, 2.95, 0.6);
    for (const dx of [-1.8, 1.8]) pot(x + dx, 2.75, 0.35);
  }
  for (let i = 0; i <= 30; i++) { const x = -6 + i * 0.4; add(ball(0.045), warm, x, 3.55 + (x / 6) ** 2 * 0.5, 3); }

  scene.add(root);
}
