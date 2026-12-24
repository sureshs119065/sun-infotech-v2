import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

// x, z are floor positions. face: 0 looks toward the street, PI into the shop.
const STAFF = { Shirt: 0x12306e }; // shop uniform
const PEOPLE = [
  { role: 'greet', x: -1.9, z: 0.75, face: 0.15, ...STAFF },
  { role: 'greet', x: 1.9, z: 0.75, face: -0.15, woman: true, ...STAFF },
  { role: 'walk', x: -5, z: 4, speed: 0.9, Shirt: 0x8c2f39, Pants: 0x1f2a44 },
  { role: 'walk', x: 4, z: 5.6, speed: -0.75, woman: true, Shirt: 0x2f7d6b },
  { role: 'sit', x: -1.1, z: -14.6, face: 0, ...STAFF },
  { role: 'sit', x: 1.1, z: -14.6, face: 0, woman: true, ...STAFF },
  { role: 'talk', x: -2, z: -6.6, face: Math.PI / 2, ...STAFF },
  { role: 'talk', x: -1.05, z: -6.6, face: -Math.PI / 2, woman: true, Shirt: 0xb8862f, Pants: 0x2b3550 },
];
const JOINTS = ['Hips', 'Spine', 'Head', 'ArmL', 'ArmR', 'ForeL', 'ForeR', 'LegL', 'LegR', 'ShinL', 'ShinR', 'Ponytail'];

export async function addPeople({ scene, camera }) {
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .loadAsync(`${import.meta.env.BASE_URL}models/people.glb`);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const people = PEOPLE.map((spec, i) => {
    const body = gltf.scene.clone(true);
    body.traverse((o) => {
      const key = o.isMesh && o.material.name.replace('P_', '');
      if (spec[key]) { o.material = o.material.clone(); o.material.color.setHex(spec[key]); }
    });
    const j = Object.fromEntries(JOINTS.map((n) => [n, body.getObjectByName(n)]));
    j.Ponytail.visible = Boolean(spec.woman);
    body.scale.setScalar(spec.woman ? 0.95 : 1);
    body.position.set(spec.x, 0, spec.z);
    body.rotation.y = spec.face ?? 0;
    scene.add(body);
    return { ...spec, body, j, t: i * 1.7, stride: 0, waved: -1 };
  });

  const pose = (p) => {
    const { j, t, role } = p;
    j.Spine.rotation.x = Math.sin(t * 1.6) * 0.012; // breathing
    j.Head.rotation.set(0, Math.sin(t * 0.5) * 0.18, 0);
    for (const [s, side] of [['L', 1], ['R', -1]]) {
      j[`Arm${s}`].rotation.set(0, 0, side * 0.07);
      j[`Fore${s}`].rotation.set(-0.12, 0, 0);
    }
    if (role === 'sit') {
      j.Hips.position.y = 0.6;
      for (const s of ['L', 'R']) {
        j[`Leg${s}`].rotation.x = -1.52; j[`Shin${s}`].rotation.x = 1.52;
        j[`Arm${s}`].rotation.x = -0.55;
        j[`Fore${s}`].rotation.x = -1.15 + Math.sin(t * 7 + (s === 'L' ? 0 : 2)) * 0.09; // working hands
      }
      j.Head.rotation.x = 0.28;
    }
    if (role === 'talk') {
      const speaking = Math.sin(t * 0.8) > 0;
      j.ForeR.rotation.x = speaking ? -1.1 + Math.sin(t * 3) * 0.25 : -0.3;
      j.ArmR.rotation.x = speaking ? -0.3 : 0;
      j.Head.rotation.x = Math.sin(t * 2.2) * 0.05;
    }
  };

  const near = new THREE.Vector3();
  return function update(dt) {
    if (document.documentElement.classList.contains('locked')) return;
    for (const p of people) {
      if (!still) p.t += dt;
      pose(p);
      near.copy(camera.position).sub(p.body.position).setY(0);
      const distance = near.length();

      if (p.role === 'walk') {
        // Stops for the visitor instead of walking through them.
        const moving = !still && distance > 1.6;
        if (moving) {
          p.body.position.x += p.speed * dt;
          if (Math.abs(p.body.position.x) > 6) { p.speed *= -1; p.body.position.x = Math.sign(p.body.position.x) * 6; }
          p.stride += Math.abs(p.speed) * dt * (Math.PI * 2 / 1.5); // tied to distance, so feet do not slide
        }
        p.body.rotation.y = Math.sign(p.speed) * Math.PI / 2;
        const swing = moving ? Math.sin(p.stride) : 0;
        p.j.Hips.position.y = 0.95 + (moving ? Math.abs(Math.cos(p.stride)) * 0.025 - 0.015 : 0);
        for (const [s, side] of [['L', 1], ['R', -1]]) {
          p.j[`Leg${s}`].rotation.x = -swing * side * 0.45;
          p.j[`Shin${s}`].rotation.x = moving ? Math.max(0, Math.cos(p.stride) * side) * 0.8 : 0;
          p.j[`Arm${s}`].rotation.x = swing * side * 0.35;
        }
      }

      if (p.role === 'greet' && distance < 7) {
        const turn = Math.atan2(near.x, near.z) - p.body.rotation.y;
        p.j.Head.rotation.y = THREE.MathUtils.clamp(Math.atan2(Math.sin(turn), Math.cos(turn)), -0.9, 0.9);
        if (p.waved < 0 && !still) p.waved = p.t;
        if (p.waved >= 0 && p.t - p.waved < 2.4) {
          const lift = Math.min(1, (p.t - p.waved) * 3, (p.waved + 2.4 - p.t) * 3);
          p.j.ArmR.rotation.z = -1.7 * lift;
          p.j.ForeR.rotation.z = (-1.2 + Math.sin(p.t * 9) * 0.35) * lift;
        }
      }
    }
  };
}
