import * as THREE from './vendor/three.module.min.js';

THREE.ColorManagement.enabled = false;

export const AFFINE = 0.62;

export const U = {
  uSnap: { value: new THREE.Vector2(90, 60) },
  uFogColor: { value: new THREE.Color(0.86, 0.56, 0.40) },
  uFogNear: { value: 80 },
  uFogFar: { value: 560 },
  uLightDir: { value: new THREE.Vector3(-0.62, 0.42, -0.68).normalize() },
  uLightCol: { value: new THREE.Color(1.18, 0.84, 0.52) },
  uSky: { value: new THREE.Color(0.62, 0.52, 0.72) },
  uGround: { value: new THREE.Color(0.44, 0.28, 0.22) },
  uTime: { value: 0 },
};

const VS = `
uniform vec2 uSnap;
uniform float uFogNear, uFogFar, uFogMul, uTime, uEmit;
uniform vec3 uLightDir, uLightCol, uSky, uGround, uTint, uFlash;
uniform vec2 uSpec, uScroll;
varying vec2 vUv;
varying vec3 vAff;
varying vec3 vCol;
varying float vFog;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vec3 col = uTint;
#ifdef USE_COLOR
  col *= color.rgb;
#endif
#ifdef LIT
  vec3 n = normalize(mat3(modelMatrix) * normal);
  float dif = max(dot(n, uLightDir), 0.0);
  vec3 amb = mix(uGround, uSky, n.y * 0.5 + 0.5);
  vec3 base = col;
  col = base * (amb + uLightCol * dif) + base * uEmit;
#ifdef SPEC
  vec3 vd = normalize(cameraPosition - wp.xyz);
  vec3 hv = normalize(uLightDir + vd);
  float sp = pow(max(dot(n, hv), 0.0), uSpec.y) * uSpec.x;
  float fr = pow(1.0 - max(dot(n, vd), 0.0), 3.0);
  col += uLightCol * sp + uSky * fr * 0.7 * uSpec.x;
  col += uFlash * (max(n.y, 0.0) * 0.7 + fr * 0.8);
#endif
#endif
  vCol = col;
  vec4 mv = viewMatrix * wp;
  vFog = 0.0;
#ifdef FOG
  vFog = clamp((length(mv.xyz) - uFogNear) / (uFogFar - uFogNear), 0.0, 1.0) * uFogMul;
#endif
  vec4 p = projectionMatrix * mv;
#ifndef NOSNAP
  if (p.w > 0.0) p.xy = floor(p.xy / p.w * uSnap + 0.5) / uSnap * p.w;
#endif
  gl_Position = p;
  vec2 t = uv;
#ifdef SCROLL
  t += uScroll * uTime;
#endif
  vUv = t;
  vAff = vec3(t * p.w, p.w);
}
`;

const FS = `
uniform sampler2D tMap;
uniform float uAff, uOpacity;
uniform vec3 uFogColor;
varying vec2 vUv;
varying vec3 vAff;
varying vec3 vCol;
varying float vFog;
void main() {
  vec4 c = vec4(vCol, uOpacity);
#ifdef HAS_MAP
  vec2 uv = mix(vUv, vAff.xy / vAff.z, uAff);
  vec4 t = texture2D(tMap, uv);
#ifdef ALPHATEST
  if (t.a < 0.5) discard;
#endif
  c *= t;
#endif
  c.rgb = mix(c.rgb, uFogColor, vFog);
  gl_FragColor = c;
}
`;

export function ps1Material(o = {}) {
  const defines = {};
  if (o.map) defines.HAS_MAP = '';
  if (o.lit) defines.LIT = '';
  if (o.spec) defines.SPEC = '';
  if (o.fog !== false) defines.FOG = '';
  if (o.alphaTest) defines.ALPHATEST = '';
  if (o.scroll) defines.SCROLL = '';
  if (o.snap === false) defines.NOSNAP = '';
  const c = o.color || [1, 1, 1];
  const uniforms = {
    ...U,
    tMap: { value: o.map || null },
    uAff: { value: o.affine ?? 0 },
    uTint: { value: new THREE.Color(c[0], c[1], c[2]) },
    uSpec: { value: new THREE.Vector2(o.spec ? o.spec[0] : 0, o.spec ? o.spec[1] : 16) },
    uScroll: { value: new THREE.Vector2(...(o.scroll || [0, 0])) },
    uFogMul: { value: o.fogMul ?? 1 },
    uEmit: { value: o.emit ?? 0 },
    uFlash: { value: new THREE.Color(0, 0, 0) },
    uOpacity: { value: o.opacity ?? 1 },
  };
  const m = new THREE.ShaderMaterial({
    uniforms, defines, vertexShader: VS, fragmentShader: FS,
    vertexColors: !!o.vertexColors,
    transparent: !!o.transparent,
    side: o.side ?? THREE.FrontSide,
    depthWrite: o.depthWrite ?? true,
    blending: o.blending ?? THREE.NormalBlending,
  });
  if (o.polygonOffset) { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; }
  return m;
}

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvasTex(w, h, draw, repeat = true) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const g = cv.getContext('2d');
  g.imageSmoothingEnabled = false;
  draw(g, w, h);
  const t = new THREE.CanvasTexture(cv);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.colorSpace = THREE.NoColorSpace;
  if (repeat) { t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; }
  else { t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.ClampToEdgeWrapping; }
  return t;
}

function noiseFill(g, w, h, base, amp, r) {
  const img = g.createImageData(w, h);
  for (let i = 0; i < w * h; i++) {
    const n = (r() - 0.5) * amp;
    img.data[i * 4] = base[0] + n;
    img.data[i * 4 + 1] = base[1] + n;
    img.data[i * 4 + 2] = base[2] + n;
    img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
}

const JP = '"DotGothic16", "Hiragino Kaku Gothic ProN", "Yu Gothic", "Meiryo", sans-serif';

export function makeTextures() {
  const r = rng(98);
  const T = {};
  T.road = canvasTex(128, 128, (g, w, h) => {
    noiseFill(g, w, h, [64, 60, 70], 22, r);
    g.fillStyle = 'rgba(30,28,36,0.35)';
    g.fillRect(14, 0, 18, h); g.fillRect(56, 0, 16, h); g.fillRect(97, 0, 18, h);
    g.fillStyle = '#dcd9cc';
    g.fillRect(5, 0, 2, h); g.fillRect(121, 0, 2, h);
    g.fillStyle = '#d2cfc2';
    g.fillRect(42, 0, 2, 56); g.fillRect(84, 0, 2, 56);
  });
  T.wall = canvasTex(64, 64, (g, w, h) => {
    noiseFill(g, w, h, [150, 146, 152], 26, r);
    g.fillStyle = 'rgba(40,30,40,0.35)'; g.fillRect(0, 50, w, 14);
    g.fillStyle = '#d8d6d8'; g.fillRect(0, 0, w, 5);
    g.fillStyle = 'rgba(30,25,30,0.5)'; g.fillRect(31, 5, 1, 59); g.fillRect(63, 5, 1, 59);
    g.fillStyle = '#f2c230'; for (let x = 4; x < w; x += 16) g.fillRect(x, 20, 4, 3);
  });
  T.tunnel = canvasTex(64, 64, (g, w, h) => {
    g.fillStyle = '#6e6a62'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) {
      const v = 200 + (r() - 0.5) * 30;
      g.fillStyle = `rgb(${v},${v - 6},${v - 18})`;
      g.fillRect(x + 1, y + 1, 7, 7);
    }
  });
  T.concrete = canvasTex(64, 64, (g, w, h) => {
    noiseFill(g, w, h, [128, 124, 132], 30, r);
    g.fillStyle = 'rgba(20,15,25,0.3)'; for (let y = 0; y < h; y += 16) g.fillRect(0, y, w, 1);
  });
  T.ground = canvasTex(128, 128, (g, w, h) => {
    noiseFill(g, w, h, [20, 17, 30], 10, r);
    for (let k = 0; k < 40; k++) {
      g.fillStyle = r() < 0.5 ? '#151222' : '#251d33';
      g.fillRect(Math.floor(r() * 120), Math.floor(r() * 120), 6 + Math.floor(r() * 18), 6 + Math.floor(r() * 18));
    }
    g.fillStyle = '#6e4428';
    for (let p = 0; p < w; p += 32) { g.fillRect(p, 0, 2, h); g.fillRect(0, p, w, 2); }
    for (let k = 0; k < 90; k++) {
      const c = ['#ffcf7a', '#ffffff', '#ff8a5c', '#9fd8ff'][Math.floor(r() * 4)];
      g.fillStyle = c;
      const onX = r() < 0.5;
      const lane = Math.floor(r() * 4) * 32;
      if (onX) g.fillRect(lane, Math.floor(r() * h), 2, 1); else g.fillRect(Math.floor(r() * w), lane, 1, 2);
    }
  });
  T.water = canvasTex(64, 64, (g, w, h) => {
    g.fillStyle = '#0c1430'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 70; k++) {
      g.fillStyle = r() < 0.15 ? '#ffc070' : (r() < 0.5 ? '#25386c' : '#1a2856');
      g.fillRect(Math.floor(r() * w), Math.floor(r() * h), 2 + Math.floor(r() * 7), 1);
    }
  });
  const win = (palette, litP, rowBias) => canvasTex(64, 64, (g, w, h) => {
    g.fillStyle = '#1a1726'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < 8; y++) {
      const rowLit = r() < rowBias;
      for (let x = 0; x < 8; x++) {
        const lit = rowLit || r() < litP;
        g.fillStyle = lit ? palette[Math.floor(r() * palette.length)] : '#2b2e44';
        g.fillRect(x * 8 + 2, y * 8 + 2, 5, 4);
      }
    }
  });
  T.winWarm = win(['#ffd38a', '#ffb860', '#fff0c0'], 0.42, 0.08);
  T.winCool = win(['#bfe6ff', '#e8f4ff', '#9fc8ff'], 0.35, 0.25);
  T.winMix = win(['#ffd38a', '#bfe6ff', '#ff9ad0', '#fff0c0'], 0.3, 0.05);
  T.glow = canvasTex(32, 32, (g, w, h) => {
    const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.25, 'rgba(255,255,255,0.7)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  }, false);
  T.glow.magFilter = THREE.LinearFilter;
  T.glow.minFilter = THREE.LinearFilter;
  T.chevron = canvasTex(64, 32, (g, w, h) => {
    g.fillStyle = '#120a06'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffae1a';
    for (let k = 0; k < 3; k++) {
      const x0 = 4 + k * 20;
      g.beginPath();
      g.moveTo(x0, 4); g.lineTo(x0 + 7, 4); g.lineTo(x0 + 16, 16); g.lineTo(x0 + 7, 28); g.lineTo(x0, 28); g.lineTo(x0 + 9, 16);
      g.closePath(); g.fill();
    }
  });
  T.checker = canvasTex(64, 8, (g, w, h) => {
    for (let x = 0; x < w; x += 4) for (let y = 0; y < h; y += 4) {
      g.fillStyle = ((x + y) / 4) % 2 ? '#f0f0f0' : '#141414'; g.fillRect(x, y, 4, 4);
    }
  });
  T.plate = canvasTex(64, 32, (g, w, h) => {
    g.fillStyle = '#f4f4ec'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#1d6b3a'; g.lineWidth = 2; g.strokeRect(1, 1, w - 2, h - 2);
    g.fillStyle = '#1d6b3a'; g.textBaseline = 'middle'; g.textAlign = 'center';
    g.font = `10px ${JP}`; g.fillText('品川 330', w / 2, 9);
    g.font = `14px ${JP}`; g.fillText('さ 19-98', w / 2, 22);
  }, false);
  T.sign = (top, bottom) => canvasTex(128, 48, (g, w, h) => {
    g.fillStyle = '#0d7a45'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#f4f4f4'; g.lineWidth = 2; g.strokeRect(2, 2, w - 4, h - 4);
    g.fillStyle = '#ffffff'; g.textBaseline = 'middle';
    g.font = `18px ${JP}`; g.textAlign = 'left'; g.fillText(top, 8, 15);
    g.font = `14px ${JP}`; g.fillText(bottom, 8, 35);
    g.fillStyle = '#f4f4f4';
    g.beginPath(); g.moveTo(108, 10); g.lineTo(120, 24); g.lineTo(108, 38); g.lineTo(108, 30); g.lineTo(98, 30); g.lineTo(98, 18); g.lineTo(108, 18); g.closePath(); g.fill();
  }, false);
  T.neon = (text, color) => canvasTex(32, 32 * [...text].length, (g, w, h) => {
    g.fillStyle = '#1a0b1f'; g.fillRect(0, 0, w, h);
    g.strokeStyle = color; g.lineWidth = 2; g.strokeRect(1, 1, w - 2, h - 2);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `24px ${JP}`;
    [...text].forEach((ch, k) => {
      g.fillStyle = color; g.fillText(ch, w / 2 + 1, k * 32 + 17);
      g.fillStyle = '#ffffff'; g.globalAlpha = 0.45; g.fillText(ch, w / 2, k * 32 + 16); g.globalAlpha = 1;
    });
  }, false);
  T.banner = (text, bg, fg) => canvasTex(128, 32, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `20px ${JP}`;
    g.fillText(text, w / 2, h / 2 + 1);
  }, false);
  return T;
}

export function createPost() {
  const rt = new THREE.WebGLRenderTarget(4, 4, {
    minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true, generateMipmaps: false,
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const mat = new THREE.ShaderMaterial({
    uniforms: { tSrc: { value: rt.texture }, uDither: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
uniform sampler2D tSrc;
uniform float uDither;
varying vec2 vUv;
float bayer2(vec2 a) {
  a = floor(a);
  return fract(a.x * 0.5 + a.y * a.y * 0.75);
}
float bayer(vec2 p) {
  vec2 q = mod(floor(p), 4.0);
  return bayer2(q) * 16.0 + bayer2(floor(q * 0.5)) * 4.0;
}
void main() {
  vec3 c = texture2D(tSrc, vUv).rgb;
  float b = (bayer(gl_FragCoord.xy) / 16.0 - 0.47) / 31.0 * uDither;
  c = floor(clamp(c + b, 0.0, 1.0) * 31.0 + 0.5) / 31.0;
  gl_FragColor = vec4(c, 1.0);
}`,
    depthTest: false, depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(mesh);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  return {
    rt,
    setSize(w, h) { rt.setSize(w, h); },
    render(renderer, worldScene, camera) {
      renderer.setRenderTarget(rt);
      renderer.render(worldScene, camera);
      renderer.setRenderTarget(null);
      renderer.render(scene, cam);
    },
  };
}
