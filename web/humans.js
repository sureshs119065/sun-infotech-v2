import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

// role, x, z, facing, clothes tint, hair tint
// role, x, z, facing (walkers: speed), model
const PEOPLE = [
  ['greet', -1.9, 0.75, 0.15, 'boss'], ['greet', 1.9, 0.75, -0.15, 'sellerf'],
  ['walk', -5, 4, 0.9, 'guest'], ['walk', 4, 5.6, -0.75, 'seller'],
  ['sit', -1.1, -14.6, 0, 'tech'], ['sit', 1.1, -14.6, 0, 'tech'],
  ['talk', -2, -6.6, Math.PI / 2, 'seller'], ['talk', -1.05, -6.6, -Math.PI / 2, 'guest'],
  ['host', 0.85, -2.3, -0.15, 'hostess'],
];
const BONES = ['spine_01', 'head', 'upperarm_l', 'upperarm_r', 'lowerarm_l', 'lowerarm_r', 'thigh_l', 'thigh_r', 'calf_l', 'calf_r'];

export async function addHumans({ scene, camera }) {
  const loader = new GLTFLoader(), files = {};
  await Promise.all([...new Set(PEOPLE.map((p) => p[4]))].map(async (n) => { files[n] = await loader.loadAsync(`${import.meta.env.BASE_URL}models/npc_${n}.glb`); }));
  const drinks = (await loader.loadAsync(`${import.meta.env.BASE_URL}models/drinks.glb`)).scene;
  const shade = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22, depthWrite: false });
  const q = new THREE.Quaternion(), parent = new THREE.Quaternion(), world = new THREE.Quaternion(), e = new THREE.Euler();
  const people = PEOPLE.map(([role, x, z, face, model], i) => {
    const body = clone(files[model].scene);
    body.traverse((o) => {
      if (!o.isMesh) return;
      o.frustumCulled = false;
      o.material = o.material.clone();
      if (o.material.transparent) Object.assign(o.material, { transparent: false, alphaTest: 0.4, depthWrite: true });
    });
    body.scale.setScalar(1.04 + (i % 3) * 0.035);
    body.position.set(x, role === 'walk' ? -0.12 : role === 'sit' ? -0.42 : 0, z);
    body.rotation.y = role === 'walk' ? 0 : face;
    scene.add(body);
    if (role !== 'sit') {
      const blob = new THREE.Mesh(new THREE.CircleGeometry(0.3, 24), shade);
      blob.rotation.x = -Math.PI / 2; blob.position.y = 0.012; body.add(blob);
    }
    if (role === 'host') { drinks.position.set(0, 1.02, 0.34); body.add(drinks); }
    const bones = Object.fromEntries(BONES.map((n) => { const b = body.getObjectByName(n); return [n, [b, b.quaternion.clone()]]; }));
    return { role, body, bones, speed: face, t: i * 1.7 };
  });

  // Rotates a bone about the person's own axes: x bends forward or back, y turns, z raises to the side.
  const turn = (p, name, x, y = 0, z = 0) => {
    const [bone, rest] = p.bones[name];
    bone.parent.updateWorldMatrix(true, false);
    bone.parent.getWorldQuaternion(parent);
    world.copy(p.body.quaternion).multiply(q.setFromEuler(e.set(x, y, z))).multiply(q.copy(p.body.quaternion).invert());
    bone.quaternion.copy(parent).invert().multiply(world).multiply(parent).multiply(rest);
  };

  return (dt) => {
    if (document.documentElement.classList.contains('locked')) return;
    for (const p of people) {
      p.t += dt;
      const t = p.t, dx = camera.position.x - p.body.position.x, dz = camera.position.z - p.body.position.z, near = Math.hypot(dx, dz);
      const walking = p.role === 'walk' && near > 1.6;
      if (p.role === 'walk') {
        if (walking) p.body.position.x += p.speed * dt;
        if (Math.abs(p.body.position.x) > 7) { p.body.position.x = Math.sign(p.body.position.x) * 7; p.speed *= -1; }
        p.body.rotation.y = Math.sign(p.speed) * Math.PI / 2;
      }
      const step = walking ? Math.sin(t * 5) : 0;
      let look = Math.sin(t * 0.5) * 0.25;
      if ((p.role === 'greet' || p.role === 'host') && near < 7) { const a = Math.atan2(dx, dz) - p.body.rotation.y; look = THREE.MathUtils.clamp(Math.atan2(Math.sin(a), Math.cos(a)), -0.8, 0.8); }
      turn(p, 'spine_01', Math.sin(t * 1.6) * 0.015, Math.sin(t * 0.7) * 0.05);
      turn(p, 'head', p.role === 'sit' ? 0.25 : Math.sin(t * 2) * 0.04, look);
      for (const [s, side] of [['l', 1], ['r', -1]]) {
        let armX = step * side * 0.4, armZ = -0.6 * side, fore = -0.2, leg = -step * side * 0.45, knee = walking ? Math.max(0, Math.cos(t * 5) * side) * 0.8 : 0;
        if (p.role === 'sit') { armX = -0.5; fore = -1.1 + Math.sin(t * 7 + side) * 0.1; leg = -1.5; knee = 1.5; }
        if (p.role === 'talk' && s === 'r' && Math.sin(t * 0.8) > 0) { armX = -0.4; fore = -1.1 + Math.sin(t * 3) * 0.3; }
        if (p.role === 'greet' && s === 'r' && near < 7 && t % 7 < 3) { armZ = -1.0; armX = 0; fore = 0; }
        if (p.role === 'host') { armX = -0.15; armZ = -0.6 * side; fore = -1.35; }
        turn(p, `upperarm_${s}`, armX, 0, armZ);
        const waving = p.role === 'greet' && s === 'r' && near < 7 && t % 7 < 3;
        turn(p, `lowerarm_${s}`, fore, 0, waving ? -1.6 + Math.sin(t * 9) * 0.35 : 0);
        turn(p, `thigh_${s}`, leg);
        turn(p, `calf_${s}`, knee);
      }
    }
  };
}
