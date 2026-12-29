import { SCREEN_W as W, SCREEN_H as H } from '../transition.mjs';
import { TURBO_CFG } from '../road-cfgs.mjs';
import { px, drawStrip } from './eight-bit-world.mjs';
import { STRIPS, VIEW_HORIZON_Y as HORIZON, PLAYER_Y, createView, projectPoint } from './road-projection.mjs';
import { drawExplosion, drawSmoke } from './eight-bit-cars.mjs';
import { drawTraffic, playerScreenX, blinksOut, shake } from './eight-bit.mjs';
import { drawArcadeHud, drawArcadeSigns } from './arcade-hud.mjs';

const HUD = { strip: '#180830', label: '#ff70c0', ink: '#ffe14d', life: '#ff4060', spent: '#48285c' };
const ROADS = {
  city: { curb: ['#f4f4f4', '#6a6a80'], asphalt: '#3c3c4c', edges: ['#ffe14d', '#ffe14d'], dash: '#f4f4f4' },
  tunnel: { curb: ['#ffb030', '#6a3c14'], asphalt: '#2c2428', edges: ['#ffd070', '#ffd070'], dash: '#ffd070' },
  coast: { curb: ['#ff5a3c', '#f4f4f4'], asphalt: '#54545c', edges: ['#f4f4f4', '#f4f4f4'], dash: '#f4f4f4' },
};
const SKIES = {
  city: ['#1c1050', '#48187c', '#a0307c', '#f0683c'],
  coast: ['#1088f0', '#38a8ff', '#78ccff', '#c8f0ff'],
};
const mod = (value, period) => ((value % period) + period) % period;

function drawSky(ctx, scene) {
  SKIES[scene].forEach((color, i) => px(ctx, 0, i * 40, W, 40, color));
}

function drawCityFar(ctx, shift) {
  for (let i = 0; i < 24; i++) {
    const x = mod(i * 26 + shift * 0.5, 624) - 60;
    const h = 22 + ((i * 37) % 48);
    px(ctx, x, HORIZON - h, 24, h, i % 2 ? '#241048' : '#301858');
    for (let k = 0; k < 6; k++) if ((i + k * 5) % 4) px(ctx, x + 4 + (k % 2) * 10, HORIZON - h + 5 + Math.floor(k / 2) * 11, 5, 5, '#ffd060');
  }
  px(ctx, 0, HORIZON, W, H - HORIZON, '#282438');
}

function drawCoastFar(ctx, shift) {
  px(ctx, mod(330 + shift * 0.3, 560) - 60, 48, 34, 34, '#fff4a0');
  px(ctx, 0, HORIZON - 10, W, H - HORIZON + 10, '#1870d0');
  for (let i = 0; i < 26; i++) px(ctx, mod(i * 53 + shift, 480) - 20, HORIZON - 6 + ((i * 13) % 100), 16 + (i % 3) * 8, 2, '#70c4ff');
  px(ctx, W / 2, HORIZON, W / 2, H - HORIZON, '#f0d088');
}

function drawBuilding(ctx, { x, y, half, scale }, side, k) {
  const w = 150 * scale;
  const h = (190 + (k % 3) * 60) * scale;
  const left = side < 0 ? x - half * 1.45 - w : x + half * 1.45;
  px(ctx, left, y - h, w, h, ['#5c2c80', '#28508c', '#80304c'][k % 3]);
  px(ctx, side < 0 ? left + w * 0.86 : left, y - h, w * 0.14, h, '#180c30');
  if (scale < 0.16) return;
  for (let i = 0; i < 8; i++) px(ctx, left + w * (0.18 + (i % 2) * 0.32), y - h * (0.9 - Math.floor(i / 2) * 0.2), w * 0.2, h * 0.09, (i + k) % 3 ? '#ffd060' : '#382048');
}

function drawPalm(ctx, { x, y, half, scale }, side) {
  const at = x + side * half * 1.6;
  px(ctx, at - 5 * scale, y - 130 * scale, 10 * scale, 130 * scale, '#8c5a28');
  for (const [dx, dy, w] of [[-50, -140, 48], [2, -140, 48], [-34, -156, 68], [-60, -126, 24], [36, -126, 24]]) px(ctx, at + dx * scale, y + dy * scale, w * scale, 15 * scale, '#18a048');
}

function alongRoad(view, gap, far, draw) {
  const first = Math.floor(view.scroll / gap);
  for (let k = first + Math.floor(far / gap); k > first; k--) draw(projectPoint(view, k * gap - view.scroll), k);
}

const SIDES = {
  city: (ctx, view) => alongRoad(view, 16, 100, (at, k) => {
    drawBuilding(ctx, at, -1, k);
    drawBuilding(ctx, at, 1, k + 1);
  }),
  coast: (ctx, view) => alongRoad(view, 18, 100, (at) => drawPalm(ctx, at, 1)),
};

function drawTunnel(ctx, view, exit, next) {
  px(ctx, 0, 0, W, H, '#8c4c18');
  const first = Math.floor(view.scroll / 8);
  for (let k = first + 1; k < first + 14; k++) {
    const z = k * 8 - view.scroll;
    if (z > exit) break;
    drawMouth(ctx, projectPoint(view, z), k % 2 ? '#6a3810' : '#a85c20');
  }
  if (exit < 100) drawMouth(ctx, projectPoint(view, exit), SKIES[next][3]);
}

function drawMouth(ctx, { x, y, half }, color) {
  px(ctx, x - half * 1.3, y - half * 1.25, half * 2.6, half * 1.25, color);
  px(ctx, x - half * 1.05, y - half * 1.42, half * 2.1, half * 0.18, color);
  if (color.startsWith('#a')) for (const side of [-0.7, 0.55]) px(ctx, x + half * side, y - half * 1.3, half * 0.15, half * 0.06, '#fff0b0');
}

function drawEntrance(ctx, at) {
  px(ctx, at.x - at.half * 2.6, at.y - at.half * 2, at.half * 5.2, at.half * 2, '#5c5468');
  px(ctx, at.x - at.half * 2.6, at.y - at.half * 2, at.half * 5.2, at.half * 0.14, '#ffb030');
  drawMouth(ctx, at, '#1c100c');
}

function sceneAhead({ distance }) {
  const { track } = TURBO_CFG;
  const scene = track.sceneAt(distance);
  for (let z = 2; z < 100; z += 2) if (track.sceneAt(distance + z) !== scene) return { scene, next: track.sceneAt(distance + z), z };
  return { scene, next: scene, z: 100 };
}

const FAR_VIEWS = { city: drawCityFar, coast: drawCoastFar };

function drawPlace(ctx, view, { scene, next, z }) {
  if (scene === 'tunnel') {
    drawTunnel(ctx, view, z, next);
    return;
  }
  drawSky(ctx, scene);
  FAR_VIEWS[scene](ctx, Math.round(view.shift));
  if (next !== 'tunnel' || z > 40) SIDES[scene](ctx, view);
  if (next === 'tunnel') drawEntrance(ctx, projectPoint(view, z));
}

const lamp = (x, y, w, h) => [-1, 1].map((side) => [side * x - w / 2, y, w, h]);

// Open wheeler: fat bare tyres, a wing wider than the body and the helmet in sight. Blocks: [colour, [left, top, width, height]...].
const RACER = [
  ['rgba(0,0,0,0.38)', [-50, 18, 100, 7]],
  ['#141418', ...lamp(39, -8, 22, 30)], ['#48485a', ...lamp(39, -2, 14, 3), ...lamp(39, 8, 14, 3)],
  ['#8c8c9c', [-30, 6, 60, 5]],
  ['#d81c28', [-20, -8, 40, 26]], ['#ff5058', [-16, -12, 32, 8]],
  ['#f4f4f4', [-8, -26, 16, 14]], ['#203878', [-8, -20, 16, 4]],
  ['#181820', [-12, 4, 24, 14]], ['#c8c8d4', ...lamp(6, 9, 7, 7)],
  ['#101014', [-22, -4, 44, 8]], ['#ff5a48', ...lamp(8, -3, 6, 6), ...lamp(17, -3, 6, 6)],
  ['#a01018', ...lamp(26, -16, 4, 16)], ['#f6ead0', [-46, -20, 92, 8], [-20, 14, 40, 4]], ['#d81c28', ...lamp(44, -22, 6, 14)],
];

// Traffic of the avenue: a square saloon, a low sports car and a delivery van.
const SALOON = [
  ['rgba(0,0,0,0.38)', [-40, 19, 80, 6]], ['#141418', ...lamp(30, 10, 14, 13)],
  ['#e8b020', [-38, -6, 76, 22]], ['#c08810', [-38, 8, 76, 4]], ['#e8b020', [-29, -28, 58, 22]], ['#28344c', [-24, -24, 48, 15]],
  ['#ff3020', ...lamp(31, -2, 10, 8)], ['#f4f4f4', [-11, 0, 22, 7]], ['#a0a0ac', [-40, 13, 80, 4]],
];
const SPORT = [
  ['rgba(0,0,0,0.38)', [-46, 19, 92, 6]], ['#141418', ...lamp(35, 8, 18, 15)],
  ['#18a0c8', [-44, 0, 88, 15]], ['#40d0f0', [-38, -5, 76, 5]], ['#0c6888', [-26, -15, 52, 10]], ['#101828', [-21, -13, 42, 7]],
  ['#101828', [-36, 4, 72, 6]], ['#ff6030', ...lamp(28, 5, 12, 4)],
];
const VAN = [
  ['rgba(0,0,0,0.38)', [-37, 19, 74, 6]], ['#141418', ...lamp(26, 10, 14, 13)],
  ['#e8ecf0', [-35, -48, 70, 64]], ['#a8b0bc', [-1, -44, 2, 54], [-35, 9, 70, 7]], ['#28344c', ...lamp(16, -42, 24, 17)],
  ['#30a850', [-35, -18, 70, 9]], ['#ff3020', ...lamp(30, -4, 6, 11)],
];
const TRAFFIC = [SALOON, SPORT, VAN];

function drawBlocks(ctx, blocks, x, y, scale = 1) {
  for (const [color, ...rects] of blocks) {
    for (const [left, top, w, h] of rects) px(ctx, x + left * scale, y + top * scale, w * scale, h * scale, color);
  }
}

const drawTurboCar = (ctx, x, y) => drawBlocks(ctx, RACER, x, y);

export function drawTurboRival(ctx, x, y, scale, color) {
  drawBlocks(ctx, TRAFFIC[(color || 0) % TRAFFIC.length], x, y, scale);
}

export function drawTurboPlayer(ctx, state, x = playerScreenX(state)) {
  if (state.phase === 'crash') {
    drawExplosion(ctx, x, PLAYER_Y - 6, 1.05, state.blinkPhase);
    return;
  }
  if ((state.phase === 'over' && !state.won) || blinksOut(state)) return;
  if (state.sim?.skid) drawSmoke(ctx, x, PLAYER_Y + 16, state.clock);
  drawTurboCar(ctx, x, PLAYER_Y + shake(state));
}

export function drawTurbo(ctx, state, { T = {}, hidePlayer = false } = {}) {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  const view = createView(state);
  const place = sceneAhead(state.sim.cfg === TURBO_CFG ? state.sim : { distance: 0 });
  drawPlace(ctx, view, place);
  for (let i = 0; i < STRIPS; i++) drawStrip(ctx, view, i, ROADS[place.scene]);
  drawTraffic(ctx, state, view, drawTurboRival);
  const x = playerScreenX(state, view);
  if (!hidePlayer) drawTurboPlayer(ctx, state, x);
  drawArcadeHud(ctx, state, T, HUD);
  drawArcadeSigns(ctx, state, T, HUD, x);
  ctx.restore();
}

export function drawTurboIcon(ctx, x, y, size) {
  ctx.save();
  SKIES.city.forEach((color, i) => px(ctx, x, y + (size * i) / 8, size, size / 8 + 1, color));
  for (let i = 0; i < 5; i++) px(ctx, x + size * i * 0.2, y + size * (0.3 - (i % 3) * 0.08), size * 0.16, size * 0.3, '#241048');
  px(ctx, x, y + size / 2, size, size / 2, '#282438');
  px(ctx, x + size * 0.22, y + size / 2, size * 0.56, size / 2, '#3c3c4c');
  ctx.translate(x + size / 2, y + size * 0.74);
  ctx.scale(size / 126, size / 126);
  drawTurboCar(ctx, 0, 0);
  ctx.restore();
}
