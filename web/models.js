import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// One mesh per material, so the detailed models stay quick to draw.
function merge(node) {
  node.updateWorldMatrix(true, true);
  const back = node.matrixWorld.clone().invert(), groups = new Map(), out = new THREE.Group();
  node.traverse((o) => {
    if (!o.isMesh) return;
    let g = o.geometry.clone().applyMatrix4(back.clone().multiply(o.matrixWorld));
    g = g.index ? g.toNonIndexed() : g;
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    if (!groups.has(o.material)) groups.set(o.material, []);
    groups.get(o.material).push(g);
  });
  for (const [material, list] of groups) out.add(new THREE.Mesh(mergeGeometries(list), material));
  return out;
}

// Removes leftover demo items (speakers, keyboards, towers, poster circles) from the shop model.
function tidy(scene) {
  scene.updateMatrixWorld(true);
  const v = new THREE.Vector3();
  const zones = [
    new THREE.Box3(new THREE.Vector3(-5, 0.4, -11.6), new THREE.Vector3(-4.15, 2.6, -0.3)), // left wall shelves
    new THREE.Box3(new THREE.Vector3(1.2, 0.79, -7.5), new THREE.Vector3(4.7, 1.6, -0.3)), // on the right tables
    new THREE.Box3(new THREE.Vector3(-5, 1.25, -7), new THREE.Vector3(-4.6, 2.7, -0.3)), // poster circles
  ];
  scene.traverse((o) => {
    if (!o.isMesh || !['SIN_dark', 'SIN_metal', 'SIN_led', 'SIN_lamp'].includes(o.material.name)) return;
    const g = o.geometry.clone(), pos = g.attributes.position;
    const index = g.index ? Array.from(g.index.array) : [...Array(pos.count).keys()], keep = [];
    for (let i = 0; i < index.length; i += 3) {
      const ids = index.slice(i, i + 3);
      const inside = zones.some((z) => ids.every((k) => z.containsPoint(v.fromBufferAttribute(pos, k).applyMatrix4(o.matrixWorld))));
      if (!inside) keep.push(...ids);
    }
    g.setIndex(keep); o.geometry = g;
  });
}

export async function addModels({ scene, renderer }) {
  tidy(scene); // only clears leftover demo items; your photos stay
}
