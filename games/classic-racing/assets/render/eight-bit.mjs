import { EVOLVE_AT, META_PASSES, SCREEN_W as W, SCREEN_H as H } from '../transition.mjs';
import { px, drawWorld, traceRoad } from './eight-bit-world.mjs';
import { PLAYER_Y, VANISH_X, roadHalf, createView, projectPoint, Z_FAR } from './road-projection.mjs';
import { drawPixelPlayer, drawPixelRival, drawPixelCoin, drawExplosion, drawSmoke } from './eight-bit-cars.mjs';

const HUD_H = 44;

function poseFor(state) {
  if (!state.sim?.active) return Math.sign(state.playerLane - state.lanePosition);
  return Math.abs(state.sim.steer) > 0.35 ? Math.sign(state.sim.steer) : 0;
}

function drawHud(ctx, state, T) {
  px(ctx, 0, 0, W, HUD_H, '#101a3a');
  px(ctx, 0, HUD_H, W, 3, '#ffd23f');
  px(ctx, 0, HUD_H + 3, W, 1, '#0a1230');

  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  // Score
  ctx.font = '700 11px ui-monospace, monospace';
  ctx.fillStyle = '#8fbcff';
  ctx.fillText(T.score || 'SCR', 10, 4);
  ctx.font = '900 20px ui-monospace, monospace';
  ctx.fillStyle = '#ffe14d';
  ctx.fillText(String(Math.min(9999, Math.max(0, state.score))).padStart(4, '0'), 10, 15);
  // Best
  ctx.font = '700 11px ui-monospace, monospace';
  ctx.fillStyle = '#8fbcff';
  ctx.fillText(T.hi || 'HI', 104, 4);
  ctx.font = '900 14px ui-monospace, monospace';
  ctx.fillStyle = '#9fe0ff';
  ctx.fillText(String(Math.min(9999, Math.max(0, state.best))).padStart(4, '0'), 104, 18);
  // Lives (pixel hearts)
  ctx.font = '700 11px ui-monospace, monospace';
  ctx.fillStyle = '#8fbcff';
  ctx.fillText(T.lives || 'LIVES', 162, 4);
  for (let i = 0; i < 3; i++) {
    const alive = state.phase === 'attract' ? true : i < state.lives;
    const hx = 162 + i * 17;
    const c = alive ? '#ff5a6e' : '#2a3a66';
    px(ctx, hx, 21, 4, 4, c);
    px(ctx, hx + 8, 21, 4, 4, c);
    px(ctx, hx, 25, 12, 4, c);
    px(ctx, hx + 2, 29, 8, 2, c);
    px(ctx, hx + 4, 31, 4, 2, c);
    if (alive) px(ctx, hx + 2, 21, 3, 3, '#ffb3bd');
  }
  // Coins
  ctx.font = '700 11px ui-monospace, monospace';
  ctx.fillStyle = '#8fbcff';
  ctx.fillText(T.coins || 'COINS', 222, 4);
  px(ctx, 222, 18, 12, 12, '#8a5a00');
  px(ctx, 223, 19, 10, 10, '#ffd23f');
  px(ctx, 225, 21, 3, 6, '#fff6b0');
  ctx.font = '900 13px ui-monospace, monospace';
  ctx.fillStyle = '#ffe14d';
  ctx.fillText('x' + String(state.pickups), 240, 18);
  // Era progress
  ctx.font = '700 11px ui-monospace, monospace';
  ctx.fillStyle = '#8fbcff';
  ctx.fillText(`${T.era8 || '8 BIT'} · ${Math.min(state.passed, META_PASSES)}/${META_PASSES}`, 286, 4, 146);
  const barX = 286, barY = 20, barW = 142, barH = 10;
  px(ctx, barX, barY, barW, barH, '#22315e');
  px(ctx, barX, barY, barW, 1, '#5b78c9');
  px(ctx, barX, barY + barH - 1, barW, 1, '#0a1230');
  const ratio = Math.max(0, Math.min(1, state.passed / META_PASSES));
  if (ratio > 0) px(ctx, barX + 2, barY + 2, Math.max(2, (barW - 4) * ratio), barH - 4, '#ffd23f');
  px(ctx, barX + 2, barY + 2, Math.max(2, (barW - 4) * ratio), 2, '#fff6b0');
}

export function drawEightBitIcon(ctx, x, y, size = 72) {
  ctx.save();
  const s = size;
  px(ctx, x, y, s, s * 0.5, '#6CC8FC');
  px(ctx, x, y + s * 0.5, s, s * 0.5, '#38B838');
  px(ctx, x + s * 0.3, y + s * 0.5, s * 0.44, s * 0.5, '#74747C');
  px(ctx, x + s * 0.5, y + s * 0.52, s * 0.04, s * 0.1, '#f4f7fb');
  ctx.save();
  ctx.translate(x + s * 0.52, y + s * 0.72);
  ctx.scale(s / 84, s / 84);
  drawPixelPlayer(ctx, 0, 0);
  ctx.restore();
  ctx.strokeStyle = '#101a3a';
  ctx.lineWidth = Math.max(2, s * 0.04);
  ctx.strokeRect(x + 1, y + 1, s - 2, s - 2);
  ctx.restore();
}

function drawObject(ctx, state, view, item) {
  const at = projectPoint(view, item.z, item.x);
  if (item.kind === 'coin') drawPixelCoin(ctx, at.x, at.y, at.scale, state.clock);
  else drawPixelRival(ctx, at.x, at.y, at.scale, item.color);
}

function drawTraffic(ctx, state, view) {
  if (!state.sim?.active) return;
  const visible = state.sim.objects.filter((item) => item.z < Z_FAR && item.z > -2.5);
  visible.sort((a, b) => b.z - a.z);
  for (const item of visible) drawObject(ctx, state, view, item);
}

export function playerScreenX(state, view = createView(state)) {
  if (state.sim?.active) return projectPoint(view, 0, state.sim.playerX).x;
  const lane = Math.max(0, Math.min(2, state.lanePosition));
  return VANISH_X + ((lane - 1) * roadHalf(PLAYER_Y) * 2) / 3;
}

function blinksOut(state) {
  return state.sim?.invulnerable > 0 && state.blinkPhase === 1 && !state.reducedMotion;
}

function shake(state) {
  if (!state.sim?.offroad || state.reducedMotion || state.phase !== 'play') return 0;
  return (Math.floor(state.clock * 30) % 2) * 2;
}

function drawPlayerCar(ctx, state, x) {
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

function showsCue(state) {
  return state.phase === 'play' && !state.paused && !state.movedOnce && state.cueT < 3.5
    && state.blinkPhase === 0 && state.transitionPhase === 'done';
}

function drawCue(ctx, x) {
  ctx.font = '900 18px ui-monospace, monospace';
  ctx.fillStyle = '#ffe14d';
  ctx.strokeStyle = '#101a3a';
  ctx.lineWidth = 3;
  for (const [glyph, dx] of [['◄', -58], ['►', 44]]) {
    ctx.strokeText(glyph, x + dx, PLAYER_Y - 6);
    ctx.fillText(glyph, x + dx, PLAYER_Y - 6);
  }
}

export function drawEightBit(ctx, state, opts = {}) {
  const T = opts.T || {};
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  px(ctx, 0, 0, W, H, '#101a3a');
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

export { EVOLVE_AT, HUD_H, traceRoad };
