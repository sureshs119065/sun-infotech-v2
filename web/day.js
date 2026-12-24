import * as THREE from 'three';

export function addDay({ scene, renderer }) {
  renderer.toneMappingExposure = 0.8;
  scene.background = new THREE.Color('#8fcdf5');
  scene.environmentIntensity = 0.22;
  const sky = scene.children.find((o) => o.isHemisphereLight);
  if (sky) { sky.color.set('#cfe8ff'); sky.groundColor.set('#b09070'); sky.intensity = 0.8; }
  const sun = new THREE.DirectionalLight('#ffedc4', 1.4); sun.position.set(-8, 14, 10); scene.add(sun);
  const mat = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.9 });
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); scene.add(o); return o; };
  const glow = (color, extra) => new THREE.MeshBasicMaterial({ color, ...extra });
  add(new THREE.SphereGeometry(1.3, 24, 16), glow('#ffe24a'), -13, 11.5, -16);
  add(new THREE.SphereGeometry(2, 24, 16), glow('#fff2a0', { transparent: true, opacity: 0.3 }), -13, 11.5, -16);
  for (const [x, y] of [[-4, 10], [8, 12], [17, 9]]) for (let i = 0; i < 5; i++) add(new THREE.SphereGeometry(0.9 - Math.abs(i - 2) * 0.2, 12, 8), glow('#ffffff'), x + i * 0.8, y, -18);
  // Ground far to both sides
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(24, 0.1, 16), mat('#c9a27a'), s * 21, -0.19, 4);
  // More houses along the street
  ['#e8b7a0', '#f3e2b8', '#c96f4a', '#f0c46a'].forEach((color, i) => {
    const x = [-14.5, -20.5, 14.5, 20.5][i], h = 4.2 + (i % 2);
    add(new THREE.BoxGeometry(5.6, h, 3), mat(color), x, h / 2, -1.4);
    add(new THREE.BoxGeometry(5.9, 0.3, 3.4), mat('#b4532a'), x, h + 0.15, -1.3);
    for (const dx of [-1.6, 0, 1.6]) for (const y of [1, 3]) add(new THREE.BoxGeometry(0.8, 1.1, 0.1), mat('#1f5c73'), x + dx, y, 0.14);
  });
  for (const x of [-11.6, 11.6, -17.5, 17.5]) { // palm trees
    add(new THREE.CylinderGeometry(0.12, 0.2, 4, 10), mat('#7a5230'), x, 2, 1.6);
    for (let i = 0; i < 7; i++) {
      const leaf = add(new THREE.ConeGeometry(0.22, 2, 6), mat('#2f8a3e'), x, 4, 1.6);
      leaf.geometry.translate(0, 1, 0); leaf.rotation.set(0, i * Math.PI * 2 / 7, 1.85, 'YXZ');
    }
  }
}
