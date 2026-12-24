import * as THREE from 'three';
import { getOffer, banner } from './offers.js';

export async function addOffers({ scene }) {
  const offer = await getOffer();
  if (!offer) return;
  document.body.append(banner(offer, true));
  const c = document.createElement('canvas'); c.width = 1024; c.height = 220;
  const g = c.getContext('2d'), fill = g.createLinearGradient(0, 0, 1024, 0);
  fill.addColorStop(0, '#8e1b1b'); fill.addColorStop(0.5, '#d9481f'); fill.addColorStop(1, '#8e1b1b');
  g.fillStyle = fill; g.fillRect(0, 0, 1024, 220);
  g.strokeStyle = '#ffd45a'; g.lineWidth = 10; g.strokeRect(12, 12, 1000, 196);
  g.textAlign = 'center'; g.fillStyle = '#fff3c4';
  g.font = '700 64px Georgia'; g.fillText(offer.title, 512, 100, 950);
  g.font = 'italic 40px Georgia'; g.fillText(offer.message, 512, 170, 950);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshBasicMaterial({ map });
  // Over the shop front, and hanging inside facing the visitor.
  for (const [width, y, z] of [[4.6, 3.55, 0.75], [3.6, 2.65, -5]]) {
    const board = new THREE.Mesh(new THREE.PlaneGeometry(width, width * 220 / 1024), material);
    board.position.set(0, y, z); scene.add(board);
  }
  const flags = ['#e0234e', '#f2a71b', '#1d8a4e', '#1d4e9e'];
  for (const z of [-2, -8]) for (let i = 0; i <= 24; i++) {
    const x = -4.8 + i * 0.4;
    const flag = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.22, 3), new THREE.MeshBasicMaterial({ color: flags[i % 4] }));
    flag.position.set(x, 2.85 + (x / 4.8) ** 2 * 0.25, z); flag.rotation.x = Math.PI; scene.add(flag);
  }
}
