import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// The realistic greeter. He replaces the simple one on the left of the door.
export async function addGreeter({ scene, camera }) {
  const gltf = await new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}models/greeter.glb`);
  const body = gltf.scene;
  body.traverse((o) => {
    if (!o.isMesh) return;
    o.frustumCulled = false;
    if (o.material.transparent) Object.assign(o.material, { transparent: false, alphaTest: 0.4, depthWrite: true });
  });
  body.position.set(-1.9, 0, 0.75);
  body.rotation.y = 0.15;
  body.scale.setScalar(1.1);
  const simple = scene.children.find((o) => o.getObjectByName('Hips') && Math.hypot(o.position.x + 1.9, o.position.z - 0.75) < 0.1);
  if (simple) simple.visible = false;
  scene.add(body);

  const bone = (name) => {
    const b = body.getObjectByName(name);
    if (!b) throw new Error(`Greeter bone missing: ${name}`);
    return { b, rest: b.quaternion.clone() };
  };
  const head = bone('head'), spine = bone('spine_01'), arm = bone('upperarm_r'), fore = bone('lowerarm_r');
  const parent = new THREE.Quaternion(), turnBy = new THREE.Quaternion();
  // Turns a bone about an axis of the room, whatever the bone's own axes are.
  const rotate = ({ b, rest }, axis, angle) => {
    b.parent.updateWorldMatrix(true, false);
    b.parent.getWorldQuaternion(parent);
    turnBy.setFromAxisAngle(axis, angle);
    b.quaternion.copy(parent).invert().multiply(turnBy).multiply(parent).multiply(rest);
  };
  const UP = new THREE.Vector3(0, 1, 0), RIGHT = new THREE.Vector3(1, 0, 0);
  const front = new THREE.Vector3(0, 0, 1).applyQuaternion(body.quaternion);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let time = 0, waved = -1, look = 0;

  return (dt) => {
    if (still || document.documentElement.classList.contains('locked')) return;
    time += dt;
    rotate(spine, RIGHT, Math.sin(time * 1.6) * 0.012); // breathing
    const x = camera.position.x - body.position.x, z = camera.position.z - body.position.z;
    const near = Math.hypot(x, z) < 7;
    const to = Math.atan2(x, z) - body.rotation.y;
    look = THREE.MathUtils.damp(look, near ? THREE.MathUtils.clamp(Math.atan2(Math.sin(to), Math.cos(to)), -0.8, 0.8) : 0, 4, dt);
    rotate(head, UP, look);
    if (near && waved < 0) waved = time;
    const t = time - waved;
    const lift = waved < 0 ? 0 : THREE.MathUtils.clamp(Math.min(t * 2, (2.6 - t) * 2), 0, 1);
    rotate(arm, front, -1.15 * lift);
    rotate(fore, front, (-1.6 + Math.sin(time * 9) * 0.3) * lift);
  };
}
