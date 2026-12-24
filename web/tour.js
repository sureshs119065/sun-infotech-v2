import * as THREE from 'three';

const STOPS = [['street', 'Street'], ['door', 'Entrance'], ['hall', 'Hall'], ['phones', 'Phones'],
  ['laptops', 'Laptops'], ['lounge', 'Lounge'], ['repair', 'Repairs']];
const DOOR_TRAVEL = 1.1;
const YAW = THREE.MathUtils.degToRad(110); // furthest look left or right
const PITCH = THREE.MathUtils.degToRad(20); // furthest look up or down
const TURN_KEYS = { a: -1, arrowleft: -1, d: 1, arrowright: 1 };
const WALK_KEYS = { s: -1, arrowdown: -1, w: 1, arrowup: 1 };

export function createTour({ scene, camera, canvas }, nav) {
  scene.updateMatrixWorld(true);
  const find = (name) => {
    const o = scene.getObjectByName(name);
    if (!o) throw new Error(`Missing object in the GLB files: ${name}`);
    return o;
  };
  const points = STOPS.map(([id]) => find(`CAM_${id}`).getWorldPosition(new THREE.Vector3()));
  const path = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  // Each stop looks toward the next one; the last looks at the repair bench.
  const bench = find('HS_repair').getWorldPosition(new THREE.Vector3());
  const facing = points.map((p, i) => (points[i + 1] || bench).clone().sub(p).normalize());

  const hotspots = [];
  scene.traverse((o) => { if (o.isMesh && o.name.startsWith('HS_')) { o.visible = false; hotspots.push(o); } });

  const doors = [[find('Door_L'), -1], [find('Door_R'), 1]].map(([o, side]) => ({ o, side, x: o.position.x }));
  const doorZ = points[1].z;

  const last = STOPS.length - 1;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scrollMax = () => Math.max(1, document.documentElement.scrollHeight - innerHeight);
  const scrollTarget = () => THREE.MathUtils.clamp(scrollY / scrollMax(), 0, 1) * last;
  const locked = () => document.documentElement.classList.contains('locked'); // a panel is open

  const buttons = STOPS.map(([, label], i) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.onclick = () => window.scrollTo({ top: scrollMax() * (i / last), behavior: still ? 'auto' : 'smooth' });
    nav.append(b);
    return b;
  });

  const ray = new THREE.Raycaster();
  ray.far = 9;
  const pick = (e) => {
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camera);
    return ray.intersectObjects(hotspots, false)[0]?.object.name;
  };
  // want = where the visitor is looking to; view = the eased value on screen.
  const want = { yaw: 0, pitch: 0 }, view = { yaw: 0, pitch: 0 };
  let drag = null;
  const glide = { yaw: 0, time: 0 }; // carries the turn on after a quick drag
  const turn = (yaw, pitch = 0) => {
    want.yaw = THREE.MathUtils.clamp(want.yaw + yaw, -YAW, YAW);
    want.pitch = THREE.MathUtils.clamp(want.pitch + pitch, -PITCH, PITCH);
  };
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !e.isPrimary) return;
    glide.yaw = 0; glide.time = e.timeStamp;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (drag?.id !== e.pointerId) {
      if (e.pointerType === 'mouse') canvas.style.cursor = pick(e) ? 'pointer' : 'grab';
      return;
    }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.x = e.clientX; drag.y = e.clientY;
    drag.moved += Math.hypot(dx, dy);
    // Dragging pulls the scene, like a street view. A full-width drag turns about 180 degrees.
    const speed = Math.PI / Math.max(canvas.clientWidth, 320);
    turn(-dx * speed, e.pointerType === 'mouse' ? dy * speed : 0);
    const seconds = Math.max(8, e.timeStamp - glide.time) / 1000;
    glide.yaw = THREE.MathUtils.clamp(glide.yaw * 0.5 - (dx * speed / seconds) * 0.5, -3, 3);
    glide.time = e.timeStamp;
    canvas.style.cursor = 'grabbing';
  });
  canvas.addEventListener('pointerup', (e) => {
    if (drag?.id !== e.pointerId) return;
    const tapped = drag.moved < 8;
    if (tapped || still || e.timeStamp - glide.time > 80) glide.yaw = 0; // held still, then let go
    drag = null;
    canvas.style.cursor = 'grab';
    const name = tapped && pick(e);
    if (name) window.dispatchEvent(new CustomEvent('category', { detail: name }));
  });
  canvas.addEventListener('pointercancel', () => { drag = null; }); // a vertical swipe scrolls instead

  const held = new Set();
  addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();
    if (!(key in TURN_KEYS || key in WALK_KEYS) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (locked() || e.target.closest?.('input, textarea, select')) return;
    e.preventDefault();
    held.add(key);
  });
  addEventListener('keyup', (e) => held.delete(e.key.toLowerCase()));
  addEventListener('blur', () => held.clear());

  const dir = new THREE.Vector3(), look = new THREE.Vector3();
  let open = 0, current = -1;
  let at = scrollTarget();
  let walk = 0; // unrounded scroll position while a walk key is held
  function update(dt) {
    if (locked()) { held.clear(); drag = null; return; }

    let turning = 0, step = 0;
    held.forEach((k) => { turning += TURN_KEYS[k] || 0; step += WALK_KEYS[k] || 0; });
    if (turning) turn(turning * 1.6 * dt);
    if (!drag && glide.yaw) {
      turn(glide.yaw * dt);
      glide.yaw *= Math.exp(-5 * dt);
      if (Math.abs(glide.yaw) < 0.01) glide.yaw = 0;
    }
    if (step) {
      walk = THREE.MathUtils.clamp((walk || scrollY) + step * (scrollMax() / last) * 0.8 * dt, 0, scrollMax());
      window.scrollTo(0, walk);
    } else walk = 0;

    // Ease toward the scroll position, never faster than 2.2 stops a second.
    const target = scrollTarget();
    const next = still ? target : THREE.MathUtils.damp(at, target, 5, dt);
    at = still ? next : at + THREE.MathUtils.clamp(next - at, -2.2 * dt, 2.2 * dt);

    // Walking on brings the view back to centre; standing still keeps it.
    if (Math.abs(target - at) > 0.04 && !drag && !turning) {
      want.yaw = THREE.MathUtils.damp(want.yaw, 0, 2.5, dt);
      want.pitch = THREE.MathUtils.damp(want.pitch, 0, 2.5, dt);
    }
    view.yaw = THREE.MathUtils.damp(view.yaw, want.yaw, 18, dt);
    view.pitch = THREE.MathUtils.damp(view.pitch, want.pitch, 18, dt);

    const i = Math.min(Math.floor(at), last - 1);
    path.getPoint(at / last, camera.position);
    dir.copy(facing[i]).lerp(facing[i + 1], THREE.MathUtils.smoothstep(at - i, 0, 1)).normalize();
    const yaw = Math.atan2(dir.x, dir.z) - view.yaw;
    const pitch = Math.asin(dir.y) + view.pitch;
    dir.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    camera.lookAt(look.copy(camera.position).add(dir));

    // Doors start to open 3 m before CAM_door and stay open inside.
    const wantOpen = 1 - THREE.MathUtils.smoothstep(camera.position.z, doorZ + 0.4, doorZ + 3.4);
    open = THREE.MathUtils.damp(open, wantOpen, 8, dt);
    doors.forEach((d) => { d.o.position.x = d.x + d.side * DOOR_TRAVEL * open; });

    const near = Math.round(at);
    if (near !== current) {
      current = near;
      buttons.forEach((b, k) => b.setAttribute('aria-current', k === near));
      buttons[near].scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }
  return { update };
}
