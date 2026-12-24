import * as THREE from './assets/vendor/three.module.min.js';

let cachedGlow = null;

export function glowTexture() {
  if (cachedGlow) return cachedGlow;
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.25, 'rgba(255,255,255,0.72)');
  gradient.addColorStop(0.6, 'rgba(255,255,255,0.2)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  cachedGlow = new THREE.CanvasTexture(canvas);
  cachedGlow.colorSpace = THREE.SRGBColorSpace;
  return cachedGlow;
}

export function mesh(geometry, material, x = 0, y = 0, z = 0) {
  const item = new THREE.Mesh(geometry, material);
  item.position.set(x, y, z);
  return item;
}

export function sprite(materialOptions, scale, x = 0, y = 0, z = 0) {
  const item = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture(),
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
    ...materialOptions,
  }));
  item.scale.set(scale, scale, 1);
  item.position.set(x, y, z);
  return item;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function ease(t) {
  return t * t * (3 - 2 * t);
}

export function approach(value, target, step) {
  return value + THREE.MathUtils.clamp(target - value, -step, step);
}
