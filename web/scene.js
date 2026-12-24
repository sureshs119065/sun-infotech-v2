import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const FILES = ['exterior', 'interior', 'repair'];

function isWeak() {
  const forced = new URLSearchParams(location.search).get('quality');
  if (forced) return forced === 'low';
  return (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
}

export function createStage(canvas) {
  let low = isWeak();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !low, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x070b14);
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 80);

  // Night fill: a soft sky light plus a dim environment so metal is not black.
  const sky = new THREE.HemisphereLight(0x8fa8ff, 0x1a120c, 0.5);
  scene.add(sky);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.18;

  let composer, mirror;
  const lights = [];

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const ratio = low ? 1 : Math.min(devicePixelRatio, 1.75);
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    composer?.setPixelRatio(ratio);
    composer?.setSize(w, h);
    camera.aspect = w / h;
    // Upright phones get a taller field of view so the storefront still fits.
    camera.fov = THREE.MathUtils.clamp(2 * THREE.MathUtils.radToDeg(Math.atan(0.625 / camera.aspect)), 55, 92);
    camera.updateProjectionMatrix();
  }

  function addEffects() {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.28, 0.3, 1.2));
    composer.addPass(new OutputPass());

    const shader = {
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } },
      vertexShader: Reflector.ReflectorShader.vertexShader,
      fragmentShader: `
        uniform sampler2D tDiffuse; uniform vec3 color; varying vec4 vUv;
        void main() {
          gl_FragColor = vec4(texture2DProj(tDiffuse, vUv).rgb * color, 0.3);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    };
    mirror = new Reflector(new THREE.PlaneGeometry(18, 10.8), { textureWidth: 512, textureHeight: 512, color: 0xaab4d0, shader });
    mirror.material.transparent = true;
    mirror.material.depthWrite = false;
    mirror.rotation.x = -Math.PI / 2;
    mirror.position.set(0, 0.004, 5.6);
    scene.add(mirror);
  }

  function useLowQuality() {
    low = true;
    lights.forEach((l) => l.removeFromParent()); // many point lights are costly on weak GPUs
    sky.intensity = 1.5;
    if (mirror) { mirror.removeFromParent(); mirror.dispose(); mirror = null; }
    composer?.passes.forEach((p) => p.dispose?.());
    composer?.dispose();
    composer = null;
    resize();
  }

  async function load(onProgress) {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const done = FILES.map(() => 0);
    const report = () => onProgress(done.reduce((a, b) => a + b) / FILES.length);
    const models = await Promise.all(FILES.map(async (name, i) => {
      const gltf = await loader.loadAsync(`${import.meta.env.BASE_URL}models/${name}.glb`, (e) => {
        if (e.total) { done[i] = Math.min(e.loaded / e.total, 1); report(); }
      });
      done[i] = 1; report();
      return gltf.scene;
    }));
    models.forEach((m) => scene.add(m));
    scene.traverse((o) => { if (o.isPointLight) { o.distance = 9; lights.push(o); } });
    if (low) useLowQuality(); else addEffects();
    resize();
    addEventListener('resize', resize);
  }

  function run(update) {
    let last = performance.now(), frames = 0, total = 0;
    renderer.setAnimationLoop((now) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      update(dt);
      if (mirror) mirror.visible = camera.position.z > 0.3; // no street reflection indoors
      if (composer) composer.render(); else renderer.render(scene, camera);
      // If the first few seconds are slow, drop to low quality.
      if (!low && frames < 150 && !document.hidden) {
        frames += 1;
        if (frames > 30) total += dt;
        if (frames === 150 && total / 120 > 1 / 28) useLowQuality();
      }
    });
  }

  return { scene, camera, canvas, load, run, get low() { return low; } };
}
