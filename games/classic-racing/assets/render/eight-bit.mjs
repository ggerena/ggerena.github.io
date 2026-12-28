import { SCREEN_W as W, SCREEN_H as H } from '../transition.mjs';
import { levelProgress } from '../eras.mjs';
import { px, drawWorld } from './eight-bit-world.mjs';
import { ROAD } from '../road-sim.mjs';
import { PLAYER_Y, roadHalf, createView, projectPoint, laneOffset, turnAt, Z_FAR } from './road-projection.mjs';
import { drawPixelPlayer, drawPixelRival, drawPixelCoin, drawExplosion, drawSmoke } from './eight-bit-cars.mjs';

export function poseFor(state) {
  if (!state.sim?.active) return Math.sign(state.playerLane - state.lanePosition);
  return Math.abs(state.sim.steer) > 0.8 ? Math.sign(state.sim.steer) : 0;
}

const INK = { pink: '#ff8cb4', white: '#ffffff', yellow: '#ffff78', green: '#8cff78' };

function drawText(ctx, text, x, y, color, shadow, align = 'left', maxWidth = 140) {
  ctx.font = '900 15px ui-monospace, monospace';
  ctx.textAlign = align;
  ctx.fillStyle = shadow;
  ctx.fillText(text, x + 1, y + 1, maxWidth);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y, maxWidth);
}

export function drawHeart(ctx, x, y, color) {
  for (const [dx, dy, w, h] of [[0, 0, 4, 4], [8, 0, 4, 4], [0, 4, 12, 4], [2, 8, 8, 2], [4, 10, 4, 2]]) {
    px(ctx, x + dx, y + dy, w, h, color);
  }
}

function drawHud(ctx, state, T) {
  const points = (value) => String(Math.min(9999, Math.max(0, value)));
  const lives = state.phase === 'attract' ? 3 : state.lives;
  const speed = Math.round(state.sim?.active ? state.sim.speed : ROAD.START_KMH);
  const text = (value, x, y, color, align, maxWidth) => drawText(ctx, value, x, y, color, '#0a2a80', align, maxWidth);
  ctx.textBaseline = 'top';
  text(T.top || 'TOP', 12, 12, INK.pink, 'left', 70);
  text(points(state.best), 138, 12, INK.pink, 'right');
  text(T.score || 'SCORE', 12, 34, INK.white, 'left', 70);
  text(points(state.score), 138, 34, INK.white, 'right');
  text(T.progress || 'PROGRESS', 212, 12, INK.yellow, 'center', 96);
  text(levelProgress(state).text, 212, 34, INK.yellow, 'center');
  for (let i = 0; i < 3; i++) drawHeart(ctx, 290 + i * 17, 13, i < lives ? '#ff4060' : '#1848b0');
  text(`●${state.pickups}`, 428, 12, INK.green, 'right');
  text(T.speed || 'SPEED', 290, 34, INK.white, 'left', 58);
  text(`${speed}km/h`, 428, 34, INK.white, 'right', 76);
}

export function drawEightBitIcon(ctx, x, y, size = 72) {
  ctx.save();
  const s = size;
  px(ctx, x, y, s, s * 0.5, '#2E72FF');
  px(ctx, x, y + s * 0.5, s, s * 0.5, '#419E0C');
  px(ctx, x + s * 0.3, y + s * 0.5, s * 0.44, s * 0.5, '#525252');
  px(ctx, x + s * 0.5, y + s * 0.52, s * 0.04, s * 0.1, '#f4f7fb');
  ctx.save();
  ctx.translate(x + s * 0.52, y + s * 0.72);
  ctx.scale(s / 126, s / 126);
  drawPixelPlayer(ctx, 0, 0);
  ctx.restore();
  ctx.strokeStyle = '#101a3a';
  ctx.lineWidth = Math.max(2, s * 0.04);
  ctx.strokeRect(x + 1, y + 1, s - 2, s - 2);
  ctx.restore();
}

function drawObject(ctx, state, view, item, drawRival) {
  const at = projectPoint(view, item.z, item.x);
  if (item.kind === 'coin') drawPixelCoin(ctx, at.x, at.y, at.scale, state.clock);
  else drawRival(ctx, at.x, at.y, at.scale, item.color, turnAt(view, item.z));
}

export function drawTraffic(ctx, state, view, drawRival = drawPixelRival) {
  if (!state.sim?.active) return;
  const visible = state.sim.objects.filter((item) => item.z < Z_FAR && item.z > -2.5);
  visible.sort((a, b) => b.z - a.z);
  for (const item of visible) drawObject(ctx, state, view, item, drawRival);
}

export function playerScreenX(state, view = createView(state)) {
  return projectPoint(view, 0, state.sim?.active ? state.sim.playerX : laneOffset(state.lanePosition)).x;
}

export function blinksOut(state) {
  return !!state.sim?.respawned && state.sim.invulnerable > 0 && state.blinkPhase === 1 && !state.reducedMotion;
}

export function shake(state) {
  if (!state.sim?.offroad || state.reducedMotion || state.phase !== 'play') return 0;
  return (Math.floor(state.clock * 30) % 2) * 2;
}

export function drawPlayerCar(ctx, state, x) {
  if (state.phase === 'crash') {
    drawExplosion(ctx, x, PLAYER_Y - 6, 1.05, state.blinkPhase);
    return;
  }
  if ((state.phase === 'over' && !state.won) || blinksOut(state)) return;
  if (state.sim?.skid) drawSmoke(ctx, x, PLAYER_Y + 16, state.clock);
  drawPixelPlayer(ctx, x, PLAYER_Y + shake(state), poseFor(state));
}

function drawGoldBand(ctx) {
  const half = roadHalf(PLAYER_Y);
  px(ctx, W / 2 - half, PLAYER_Y - 10, half * 2, 24, '#e0a500');
  px(ctx, W / 2 - half, PLAYER_Y - 6, half * 2, 16, '#ffd23f');
}

export function showsCue(state) {
  return state.phase === 'play' && !state.paused && !state.movedOnce && state.cueT < 3.5
    && state.blinkPhase === 0 && state.transitionPhase === 'done';
}

export function drawCue(ctx, x) {
  ctx.font = '900 18px ui-monospace, monospace';
  ctx.fillStyle = '#ffe14d';
  ctx.strokeStyle = '#101a3a';
  ctx.lineWidth = 3;
  for (const [glyph, dx] of [['◄', -76], ['►', 62]]) {
    ctx.strokeText(glyph, x + dx, PLAYER_Y - 6);
    ctx.fillText(glyph, x + dx, PLAYER_Y - 6);
  }
}

export function drawEightBitPlayer(ctx, state) {
  drawPlayerCar(ctx, state, playerScreenX(state));
}

export function drawEightBit(ctx, state, opts = {}) {
  const T = opts.T || {};
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  const view = drawWorld(ctx, state);
  drawTraffic(ctx, state, view);
  if (opts.goldBand) drawGoldBand(ctx);
  const x = playerScreenX(state, view);
  if (!opts.hidePlayer) {
    drawPlayerCar(ctx, state, x);
  }
  if (showsCue(state)) drawCue(ctx, x);
  drawHud(ctx, state, T);
  ctx.restore();
}
