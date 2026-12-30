import { SCREEN_W as W, SCREEN_H as H } from '../transition.mjs';
import { formatStr } from '../i18n.mjs';
import { BRIDGE, TUNNEL } from '../road-hazards.mjs';
import { px } from './eight-bit-world.mjs';
import { blinksOut } from './eight-bit.mjs';
import { drawArcadeHud, drawArcadeSigns, write } from './arcade-hud.mjs';

const CX = W / 2;
const HALF = 112;
const PLAYER_Y = 258;
const UNIT = 24;
const TOP_Z = 12;
const TILE = 48;
const SPIN_S = 0.45;
const CRASH_S = 1.25;

const THEMES = {
  crt: {
    ground: '#0c0c0c', road: '#0c0c0c', dash: '#6a6a6a', oil: ['#4a4a4a', '#8a8a8a'],
    player: { body: '#ffffff', trim: '#101010', tyre: '#d8d8d8', glass: '#101010' },
    rivals: ['#b4b4b4', '#989898', '#cccccc'].map((body) => ({ body, trim: '#101010', tyre: '#8a8a8a', glass: '#101010' })),
    truck: ['#c4c4c4', '#8a8a8a', '#101010'], burst: ['#ffffff', '#8a8a8a'],
    hud: { strip: '#0c0c0c', label: '#a8a8a8', ink: '#ffffff', life: '#ffffff', spent: '#3a3a3a' },
    side: drawPylons, scan: true,
  },
  monaco: {
    ground: '#101216', road: '#17191d', dash: '#f4e6c6', oil: ['#050608', '#5a5e66'],
    player: { body: '#d83226', trim: '#f4e6c6', tyre: '#08090b', glass: '#a8d8e8' },
    rivals: [['#2c6cff', '#f4e6c6'], ['#f5c21e', '#d83226'], ['#ff8ad0', '#5a1c8c']].map(([body, trim]) => ({ body, trim, tyre: '#101014', glass: '#182040' })),
    burst: ['#f4e6c6', '#f58a23'],
    hud: { strip: '#17191d', label: '#f4e6c6', ink: '#f58a23', life: '#d83226', spent: '#3c4048' },
    side: drawTrees, tunnel: drawTunnel, spin: true,
  },
  rally: {
    ground: '#f0b428', road: '#1c2c8c', dash: '#3c54d0', oil: ['#101014', '#5a5a70'],
    player: { body: '#30b8ff', trim: '#ffffff', tyre: '#080c28', glass: '#ffe14d' },
    rivals: [['#ff3030', '#ffd0d0'], ['#e01848', '#ffe14d'], ['#ff5a1e', '#ffffff']].map(([body, trim]) => ({ body, trim, tyre: '#080c28', glass: '#400c18' })),
    burst: ['#ffffff', '#ffe14d'],
    hud: { strip: '#080c28', label: '#ffe14d', ink: '#ffffff', life: '#ff4060', spent: '#2c3470' },
    side: drawBlocks,
  },
};

const xOf = (lateral) => CX + lateral * HALF;
const yOf = (z) => PLAYER_Y - z * UNIT;
const mod = (value, period) => ((value % period) + period) % period;

function scrollOf({ sim }) {
  return (sim.scrollBase * 0.2 + sim.distance) * 0.22 * UNIT;
}

function eachTile(scroll, period, draw) {
  const shift = mod(scroll, period);
  const first = Math.floor(scroll / period);
  for (let i = -1; i <= H / period; i++) draw(shift + i * period, mod(first - i, 12));
}

function drawPylons(ctx, scroll) {
  eachTile(scroll, 24, (y) => {
    for (const side of [-1, 1]) px(ctx, CX + side * (HALF + 8) - 4, y, 8, 12, '#f0f0f0');
  });
  eachTile(scroll, 96, (y, k) => px(ctx, k % 2 ? 40 : 376, y, 24, 6, '#4a4a4a'));
}

function drawTree(ctx, x, y) {
  px(ctx, x + 4, y + 5, 26, 24, '#0c5c24');
  px(ctx, x, y, 26, 24, '#127a30');
  px(ctx, x + 5, y + 4, 10, 8, '#48c85c');
}

function drawTrees(ctx, scroll) {
  eachTile(scroll, TILE, (y, k) => {
    drawTree(ctx, k % 3 ? 22 : 52, y);
    drawTree(ctx, k % 2 ? 354 : 392, y + 20);
  });
  eachTile(scroll, 32, (y, k) => {
    for (const side of [-1, 1]) px(ctx, CX + side * (HALF + 5) - 5, y, 10, 32, k % 2 ? '#f4f4f4' : '#e02828');
  });
}

const BLOCK_POS = [[28, 374], [6, 352]];
const BLOCK_TINTS = [['#d84c20', '#ff8c50'], ['#18a058', '#50d88c'], ['#18a058', '#50d88c']];

function drawBlocks(ctx, scroll) {
  eachTile(scroll, TILE * 2, (y, k) => {
    const [body, light] = BLOCK_TINTS[k % 3];
    for (const x of BLOCK_POS[k % 2]) {
      px(ctx, x + 4, y + 8, 60, 66, '#a86c10');
      px(ctx, x, y + 4, 60, 66, body);
      px(ctx, x + 6, y + 10, 48, 10, light);
    }
  });
  for (const side of [-1, 1]) px(ctx, CX + side * (HALF + 4) - 4, 0, 8, H, '#ffffff');
}

function drawCar(ctx, x, y, { body, trim, tyre, glass }) {
  for (const [dx, dy] of [[-19, -17], [11, -17], [-20, 7], [11, 7]]) px(ctx, x + dx, y + dy, 9, 13, tyre);
  px(ctx, x - 15, y - 23, 30, 5, trim);
  px(ctx, x - 6, y - 22, 12, 12, body);
  px(ctx, x - 10, y - 11, 20, 27, body);
  px(ctx, x - 5, y - 5, 10, 9, glass);
  px(ctx, x - 2, y + 6, 4, 10, trim);
  px(ctx, x - 15, y + 16, 30, 7, body);
  px(ctx, x - 15, y + 21, 30, 2, trim);
}

function drawTruck(ctx, x, y, [box, cab, line]) {
  px(ctx, x - 14, y - 48, 28, 20, cab);
  px(ctx, x - 10, y - 43, 20, 7, line);
  px(ctx, x - 18, y - 26, 36, 74, box);
  for (let i = 0; i < 5; i++) px(ctx, x - 14, y - 18 + i * 13, 28, 3, line);
  for (const side of [-1, 1]) px(ctx, x + side * 19 - 2, y + 24, 4, 18, cab);
}

function drawOil(ctx, x, y, [stain, shine]) {
  for (const [dx, dy, w, h] of [[-20, -6, 40, 14], [-13, -13, 28, 27], [14, 8, 10, 6]]) px(ctx, x + dx, y + dy, w, h, stain);
  px(ctx, x - 9, y - 7, 12, 3, shine);
  px(ctx, x - 13, y - 3, 4, 5, shine);
}

function drawFlag(ctx, x, y) {
  px(ctx, x - 9, y - 15, 3, 31, '#ffffff');
  px(ctx, x - 6, y - 15, 19, 15, '#ffe100');
  px(ctx, x - 1, y - 11, 8, 7, '#f07800');
}

const SPRITES = {
  car: (ctx, x, y, item, theme) => {
    if (item.truck && theme.truck) drawTruck(ctx, x, y, theme.truck);
    else drawCar(ctx, x, y, theme.rivals[(item.color || 0) % theme.rivals.length]);
  },
  oil: (ctx, x, y, item, theme) => drawOil(ctx, x, y, theme.oil),
  coin: (ctx, x, y) => drawFlag(ctx, x, y),
};

const LAYERS = { bridge: 0, oil: 1, coin: 2, car: 3 };

function drawBridge(ctx, { z, length, side }) {
  const top = yOf(z + length);
  const height = length * UNIT;
  px(ctx, 0, top, W, height, '#1c60d8');
  for (let y = top + 8; y < top + height - 4; y += 18) for (let x = 14; x < W; x += 58) px(ctx, x + (y % 4) * 7, y, 20, 3, '#6cb4ff');
  const near = xOf(side * BRIDGE.EDGE);
  const far = xOf(-side);
  const left = Math.min(near, far);
  px(ctx, left, top, Math.abs(far - near), height, '#8c5a30');
  for (let y = top; y < top + height; y += 12) px(ctx, left, y, Math.abs(far - near), 2, '#5c3818');
  for (const x of [near, far]) px(ctx, x - 3, top - 6, 6, height + 12, '#ffffff');
  for (let i = 0; i < 6; i++) px(ctx, near + side * i * 11 - 5, yOf(z) + 2 + (5 - i) * 7, 12, 12, i % 2 ? '#ffe14d' : '#e02828');
}

function drawClosure(ctx, state, T, { hud }) {
  const { closed, bridgeIn, objects } = state.sim;
  const ahead = bridgeIn > 0 || objects.some((item) => item.kind === 'bridge' && item.z > 1);
  if (!closed || !ahead) return;
  const color = ['#ffe14d', '#ffffff'][Number(state.blinkPhase && !state.reducedMotion)];
  const arrow = ['◄', '►'][Number(closed < 0)];
  for (let i = 0; i < 4; i++) write(ctx, arrow, xOf((closed * 2) / 3), 62 + i * 30, { color, size: 26, align: 'center' });
  write(ctx, formatStr(T.bridgeCue || '{arrow}', { arrow }), CX, 42, { color, size: 17, align: 'center', max: 210, shadow: hud.strip });
}

function drawRoad(ctx, state, theme) {
  const scroll = scrollOf(state);
  px(ctx, 0, 0, W, H, theme.ground);
  px(ctx, CX - HALF, 0, HALF * 2, H, theme.road);
  theme.side(ctx, scroll);
  eachTile(scroll, TILE, (y) => {
    for (const lane of [-1, 1]) px(ctx, xOf(lane / 3) - 2, y, 4, 20, theme.dash);
  });
}

function drawObjects(ctx, state, theme) {
  const shown = state.sim.objects.filter((item) => LAYERS[item.kind] !== undefined && item.z < TOP_Z + 2);
  shown.sort((a, b) => LAYERS[a.kind] - LAYERS[b.kind]);
  for (const item of shown) {
    if (item.kind === 'bridge') drawBridge(ctx, item);
    else SPRITES[item.kind](ctx, xOf(item.x), yOf(item.z), item, theme);
  }
}

function drawBurst(ctx, x, y, [inner, outer], blink) {
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4 + blink * 0.4;
    px(ctx, x + Math.cos(angle) * 26 - 6, y + Math.sin(angle) * 26 - 6, 12, 12, i % 2 ? inner : outer);
  }
  px(ctx, x - 13, y - 13, 26, 26, inner);
}

function drawBeam(ctx, x, spread, reach, shade, alpha) {
  ctx.fillStyle = `rgba(244, 230, 198, ${shade * alpha})`;
  ctx.beginPath();
  ctx.moveTo(x - 18, PLAYER_Y - 20);
  ctx.lineTo(x + 18, PLAYER_Y - 20);
  ctx.lineTo(x + spread, PLAYER_Y - reach);
  ctx.lineTo(x - spread, PLAYER_Y - reach);
  ctx.closePath();
  ctx.fill();
}

function drawTunnel(ctx, state, theme) {
  const fade = Math.min(TUNNEL.DARK_S - state.tunnelT, state.tunnelT) / TUNNEL.FADE_S;
  const alpha = Math.max(0, Math.min(1, fade));
  if (alpha <= 0) return;
  ctx.save();
  ctx.fillStyle = `rgba(6, 7, 10, ${0.84 * alpha})`;
  ctx.fillRect(0, 0, W, H);
  const x = xOf(state.sim.playerX);
  drawBeam(ctx, x, 132, PLAYER_Y + 30, 0.22, alpha);
  drawBeam(ctx, x, 78, PLAYER_Y + 10, 0.16, alpha);
  ctx.globalAlpha = 0.28 * alpha;
  const shown = state.sim.objects.filter((item) => item.kind === 'car').sort((a, b) => b.z - a.z);
  shown.forEach((item) => SPRITES.car(ctx, xOf(item.x), yOf(item.z), item, theme));
  ctx.restore();
}

function drawCrash(ctx, state, theme) {
  const x = xOf(state.sim.playerX);
  const elapsed = Math.max(0, CRASH_S - state.crashT);
  if (theme.spin && !state.reducedMotion && elapsed < SPIN_S) {
    ctx.save();
    ctx.translate(x, PLAYER_Y);
    ctx.rotate((elapsed / SPIN_S) * Math.PI * 2);
    drawCar(ctx, 0, 0, theme.player);
    ctx.restore();
    return;
  }
  drawBurst(ctx, x, PLAYER_Y, theme.burst, state.blinkPhase);
}

function drawHero(ctx, state, theme) {
  const { sim, phase } = state;
  const x = xOf(sim.playerX);
  if (phase === 'crash') drawCrash(ctx, state, theme);
  else if ((phase !== 'over' || state.won) && !blinksOut(state)) {
    const skid = sim.slip > 0 && !state.reducedMotion ? Math.sign(Math.sin(sim.slip * 50)) * 2 : 0;
    drawCar(ctx, x + skid, PLAYER_Y, theme.player);
  }
  if (sim.prize > 0) write(ctx, '+2', x, PLAYER_Y - 38 - (0.7 - sim.prize) * 30, { color: '#ffffff', size: 20, align: 'center' });
}

function drawScanlines(ctx) {
  for (let y = 0; y < H; y += 4) px(ctx, 0, y, W, 1, 'rgba(0, 0, 0, 0.42)');
}

export function topdownGate(state, progress) {
  const y = progress * (PLAYER_Y + 10);
  return { x: CX - HALF, y, w: HALF * 2, h: 0, unit: 0.6, clip: { x: CX - HALF, y: 0, w: HALF * 2, h: y } };
}

function createTopdown(theme) {
  return {
    draw(ctx, state, { T = {}, hidePlayer = false } = {}) {
      ctx.save();
      drawRoad(ctx, state, theme);
      drawObjects(ctx, state, theme);
      theme.tunnel?.(ctx, state, theme);
      if (!hidePlayer) drawHero(ctx, state, theme);
      drawClosure(ctx, state, T, theme);
      if (theme.scan) drawScanlines(ctx);
      drawArcadeHud(ctx, state, T, theme.hud);
      drawArcadeSigns(ctx, state, T, theme.hud, xOf(state.sim.playerX));
      ctx.restore();
    },
    drawPlayer: (ctx, state) => drawHero(ctx, state, theme),
    drawIcon(ctx, x, y, size) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, size, size);
      ctx.clip();
      px(ctx, x, y, size, size, theme.ground);
      px(ctx, x + size * 0.2, y, size * 0.6, size, theme.road);
      for (let i = 0; i < 5; i++) for (const at of [0.16, 0.8]) px(ctx, x + size * at, y + size * i * 0.22, size * 0.05, size * 0.12, '#f4f4f4');
      ctx.translate(x + size / 2, y + size / 2);
      ctx.scale(size / 62, size / 62);
      drawCar(ctx, 0, 0, theme.player);
      ctx.restore();
    },
  };
}

export const CRT = createTopdown(THEMES.crt);
export const MONACO = createTopdown(THEMES.monaco);
export const RALLY = createTopdown(THEMES.rally);
