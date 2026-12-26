import * as THREE from './assets/vendor/three.module.min.js';

const FOG_COLOR = 0x05070f;
const FOG_DENSITY = 0.027;
const SHORT_SIDE = 240;
const MAX_LONG_SIDE = 512;
const BASE_FOV = 58;
const MAX_FOV = 92;

const camTarget = new THREE.Vector3();
const lookTarget = new THREE.Vector3();

function lowResSize(aspect) {
  if (aspect >= 1) {
    return { w: Math.min(MAX_LONG_SIDE, Math.round(SHORT_SIDE * aspect)), h: SHORT_SIDE };
  }
  return { w: SHORT_SIDE, h: Math.min(MAX_LONG_SIDE, Math.round(SHORT_SIDE / aspect)) };
}

function fovFor(aspect) {
  if (aspect >= 1) return BASE_FOV;
  const half = Math.atan(Math.tan(THREE.MathUtils.degToRad(BASE_FOV / 2)) / Math.max(aspect, 0.55));
  return Math.min(MAX_FOV, THREE.MathUtils.radToDeg(half * 2));
}

function addAmbient(scene) {
  scene.add(new THREE.AmbientLight(0x4a5f92, 0.85));
  scene.add(new THREE.HemisphereLight(0x5578bd, 0x0b0e1a, 1.05));
}

export function createStage(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(FOG_COLOR);
  scene.fog = new THREE.FogExp2(FOG_COLOR, FOG_DENSITY);
  const camera = new THREE.PerspectiveCamera(BASE_FOV, 1, 0.1, 80);
  addAmbient(scene);

  function resize() {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    const aspect = w / h;
    const size = lowResSize(aspect);
    renderer.setSize(size.w, size.h, false);
    camera.aspect = aspect;
    camera.fov = fovFor(aspect);
    camera.updateProjectionMatrix();
  }

  resize();
  return {
    renderer,
    scene,
    camera,
    resize,
    render: () => renderer.render(scene, camera),
  };
}

export function followCamera(camera, focus, dt, snap = false) {
  const portrait = camera.aspect < 1;
  camTarget.set(focus.x * 0.55, (portrait ? 5.0 : 4.5) + focus.y * 0.35, focus.z + (portrait ? 8.6 : 7.4));
  lookTarget.set(focus.x * 0.7, 0.45 + focus.y * 0.72, focus.z - (portrait ? 2.2 : 3.2));
  if (snap) camera.position.copy(camTarget);
  else camera.position.lerp(camTarget, 1 - Math.exp(-3.4 * dt));
  camera.lookAt(lookTarget);
}
