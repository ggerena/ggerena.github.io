// Era 1 renderer: authentic 1981 fixed-segment LCD (extracted from TURBO 81).
import { LANES, ROWS } from '../engine.mjs';
import { EVOLVE_AT, HORIZON_Y, SCREEN_W as W, SCREEN_H as H } from '../transition.mjs';

export const BOTTOM_Y = 294;
export const CX = W / 2;
const ON = '#171d14';
const OFF = 'rgba(23,29,20,0.068)';
const SHADOW = 'rgba(23,29,20,0.16)';

export function rowMetrics(row) {
  const stops = [0.09, 0.24, 0.43, 0.66, 0.89];
  const p = stops[row];
  const y = HORIZON_Y + p * (BOTTOM_Y - HORIZON_Y);
  const roadHalf = 48 + p * 124;
  const scale = 0.42 + p * 0.72;
  return { y, roadHalf, scale, p };
}

export function laneX(row, lane) {
  const { roadHalf } = rowMetrics(row);
  return CX + (lane - 1) * (roadHalf * 0.64);
}

const SEG_MAP = [
  [1, 1, 1, 1, 1, 1, 0],
  [0, 1, 1, 0, 0, 0, 0],
  [1, 1, 0, 1, 1, 0, 1],
  [1, 1, 1, 1, 0, 0, 1],
  [0, 1, 1, 0, 0, 1, 1],
  [1, 0, 1, 1, 0, 1, 1],
  [1, 0, 1, 1, 1, 1, 1],
  [1, 1, 1, 0, 0, 0, 0],
  [1, 1, 1, 1, 1, 1, 1],
  [1, 1, 1, 1, 0, 1, 1],
];

function makeSeg(ctx, lampTest) {
  return function segDraw(active, drawFn) {
    if (active || lampTest) {
      ctx.save();
      ctx.translate(2, 2);
      ctx.fillStyle = SHADOW;
      ctx.strokeStyle = SHADOW;
      drawFn();
      ctx.restore();
      ctx.save();
      ctx.fillStyle = ON;
      ctx.strokeStyle = ON;
      drawFn();
      ctx.restore();
    } else {
      ctx.save();
      ctx.fillStyle = OFF;
      ctx.strokeStyle = OFF;
      drawFn();
      ctx.restore();
    }
  };
}

function drawDigit(ctx, segDraw, x, y, s, val) {
  const mask = val === null ? [0, 0, 0, 0, 0, 0, 0] : SEG_MAP[val % 10];
  const t = Math.max(2, s * 0.18);
  const w = s * 0.62;
  const h = s * 0.48;
  const rects = [
    [x + t, y, w - t, t],
    [x + w, y + t, t, h - t],
    [x + w, y + h + t, t, h - t],
    [x + t, y + 2 * h, w - t, t],
    [x, y + h + t, t, h - t],
    [x, y + t, t, h - t],
    [x + t, y + h, w - t, t],
  ];
  for (let i = 0; i < 7; i++) {
    const [rx, ry, rw, rh] = rects[i];
    segDraw(!!mask[i], () => ctx.fillRect(rx, ry, rw, rh));
  }
}

function drawNumber(ctx, segDraw, x, y, s, digits, num) {
  const str = String(Math.min(Math.pow(10, digits) - 1, Math.max(0, num))).padStart(digits, '0');
  const step = s * 0.92;
  for (let i = 0; i < digits; i++) drawDigit(ctx, segDraw, x + i * step, y, s, Number(str[i]));
}

function rivalCarPath(ctx, x, y, sc) {
  const w = 44 * sc, h = 28 * sc;
  ctx.fillRect(x - w * 0.48, y + h * 0.15, w * 0.16, h * 0.34);
  ctx.fillRect(x + w * 0.32, y + h * 0.15, w * 0.16, h * 0.34);
  ctx.fillRect(x - w * 0.5, y - h * 0.08, w, h * 0.32);
  ctx.beginPath();
  ctx.moveTo(x - w * 0.34, y - h * 0.08);
  ctx.lineTo(x - w * 0.24, y - h * 0.46);
  ctx.lineTo(x + w * 0.24, y - h * 0.46);
  ctx.lineTo(x + w * 0.34, y - h * 0.08);
  ctx.closePath();
  ctx.fill();
}

function playerCarPath(ctx, x, y, sc) {
  const w = 54 * sc, h = 34 * sc;
  ctx.fillRect(x - w * 0.52, y + h * 0.02, w * 0.18, h * 0.42);
  ctx.fillRect(x + w * 0.34, y + h * 0.02, w * 0.18, h * 0.42);
  ctx.fillRect(x - w * 0.42, y - h * 0.34, w * 0.13, h * 0.22);
  ctx.fillRect(x + w * 0.29, y - h * 0.34, w * 0.13, h * 0.22);
  ctx.fillRect(x - w * 0.46, y + h * 0.28, w * 0.92, h * 0.12);
  ctx.beginPath();
  ctx.moveTo(x - w * 0.36, y + h * 0.28);
  ctx.lineTo(x - w * 0.24, y - h * 0.44);
  ctx.lineTo(x + w * 0.24, y - h * 0.44);
  ctx.lineTo(x + w * 0.36, y + h * 0.28);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(x - w * 0.12, y - h * 0.54, w * 0.24, h * 0.12);
}

function crashStarPath(ctx, x, y, r) {
  ctx.beginPath();
  const spikes = 10;
  for (let i = 0; i < spikes * 2; i++) {
    const a = (i * Math.PI) / spikes;
    const rad = i % 2 === 0 ? r : r * 0.44;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad * 0.72;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function miniCarPath(ctx, x, y) {
  ctx.fillRect(x, y + 4, 14, 5);
  ctx.fillRect(x + 3, y, 8, 4);
  ctx.fillRect(x + 1, y + 9, 3, 2);
  ctx.fillRect(x + 10, y + 9, 3, 2);
}

function drawPrintedBackdrop(ctx) {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#bcc7a6');
  grad.addColorStop(0.5, '#b2bf9b');
  grad.addColorStop(1, '#a5b38d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = 'rgba(48, 62, 42, 0.11)';
  ctx.beginPath();
  ctx.moveTo(0, HORIZON_Y);
  ctx.lineTo(42, 56);
  ctx.lineTo(84, HORIZON_Y);
  ctx.lineTo(132, 58);
  ctx.lineTo(175, HORIZON_Y);
  ctx.lineTo(270, HORIZON_Y);
  ctx.lineTo(318, 55);
  ctx.lineTo(366, HORIZON_Y);
  ctx.lineTo(405, 60);
  ctx.lineTo(W, HORIZON_Y);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(34, 46, 28, 0.24)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(10, HORIZON_Y);
  ctx.lineTo(W - 10, HORIZON_Y);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(CX - 46, HORIZON_Y);
  ctx.lineTo(CX - 186, BOTTOM_Y);
  ctx.moveTo(CX + 46, HORIZON_Y);
  ctx.lineTo(CX + 186, BOTTOM_Y);
  ctx.stroke();

  ctx.save();
  ctx.setLineDash([5, 7]);
  ctx.strokeStyle = 'rgba(34, 46, 28, 0.18)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(CX - 15, HORIZON_Y);
  ctx.lineTo(CX - 62, BOTTOM_Y);
  ctx.moveTo(CX + 15, HORIZON_Y);
  ctx.lineTo(CX + 62, BOTTOM_Y);
  ctx.stroke();
  ctx.restore();

  ctx.strokeStyle = 'rgba(34, 46, 28, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(10, 48);
  ctx.lineTo(W - 10, 48);
  ctx.stroke();
}

export function drawLcdIcon(ctx, x, y, size = 72) {
  ctx.save();
  ctx.fillStyle = '#b9c6a2';
  ctx.fillRect(x, y, size, size);
  ctx.strokeStyle = '#171d14';
  ctx.lineWidth = Math.max(2, size * 0.04);
  ctx.strokeRect(x + 1, y + 1, size - 2, size - 2);
  ctx.save();
  ctx.translate(x + size * 0.5, y + size * 0.62);
  const sc = size / 58;
  ctx.fillStyle = ON;
  playerCarPath(ctx, 0, 0, sc);
  ctx.restore();
  ctx.restore();
}

export function drawLcdPlayer(ctx, state, opts = {}) {
  const segDraw = makeSeg(ctx, !!opts.lampTest);
  const pMetrics = rowMetrics(ROWS - 1);
  ctx.save();
  for (let l = 0; l < LANES; l++) {
    const cx = laneX(ROWS - 1, l);
    const isPlayer = state.playerLane === l;
    const crashBlink = state.phase === 'crash' && state.crashLane === l && state.blinkPhase === 0;
    const active = isPlayer && state.phase !== 'over' && !crashBlink;
    segDraw(active, () => playerCarPath(ctx, cx, pMetrics.y + 4, pMetrics.scale));
  }
  ctx.restore();
}

export function drawLcd(ctx, state, opts = {}) {
  const T = opts.T || {};
  const muted = !!opts.muted;
  const lampTest = !!opts.lampTest;
  const segDraw = makeSeg(ctx, lampTest);

  ctx.save();
  drawPrintedBackdrop(ctx);

  // Top LCD HUD
  ctx.font = '700 11px ui-monospace, monospace';
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(23,29,20,0.58)';
  ctx.fillText(T.score || 'PTS', 14, 5);
  ctx.fillText(T.hi || 'HI', 108, 5);
  ctx.fillText(T.lives || 'LIVES', 196, 5);
  ctx.fillText(`${T.evolve || 'LCD → 8 BIT'} · ${Math.min(state.passed, EVOLVE_AT)}/${EVOLVE_AT}`, 274, 5, 162);

  drawNumber(ctx, segDraw, 14, 19, 18, 4, state.score);
  drawNumber(ctx, segDraw, 108, 19, 18, 4, state.best);

  for (let i = 0; i < 3; i++) {
    const alive = state.phase === 'attract' ? true : i < state.lives;
    segDraw(alive, () => miniCarPath(ctx, 196 + i * 20, 24));
  }

  // Evolution progress pips (8)
  for (let i = 0; i < EVOLVE_AT; i++) {
    const on = state.passed > i || state.evolutions > 0;
    segDraw(on, () => ctx.fillRect(274 + i * 19, 21, 13, 7));
  }

  // Sound icon segment
  segDraw(!muted, () => {
    ctx.font = '700 16px ui-monospace, monospace';
    ctx.fillText('♪', 408, 22);
  });

  // Roadside speed markers
  const postStops = [0.12, 0.34, 0.6, 0.86];
  for (let i = 0; i < postStops.length; i++) {
    const p = postStops[i];
    const y = HORIZON_Y + p * (BOTTOM_Y - HORIZON_Y);
    const roadHalf = 48 + p * 124;
    const pw = 6 + p * 10;
    const ph = 4 + p * 7;
    const on = i % 2 === state.roadPhase;
    segDraw(on, () => {
      ctx.fillRect(CX - roadHalf - pw - 10, y - ph / 2, pw, ph);
      ctx.fillRect(CX + roadHalf + 10, y - ph / 2, pw, ph);
    });
  }

  // Oncoming rival cars
  for (let r = 0; r < ROWS; r++) {
    const { y, scale } = rowMetrics(r);
    for (let l = 0; l < LANES; l++) {
      const cell = state.grid[r][l];
      const isRival = !!(cell && cell.kind === 'car');
      const cx = laneX(r, l);
      // Skip empty cells on the player row, but still draw rivals that reach it.
      if (r === ROWS - 1 && !cell && !lampTest) continue;
      segDraw(isRival, () => rivalCarPath(ctx, cx, y, scale));
    }
  }

  // Player car (skip while the transition composites its own whole-car sprite)
  const pMetrics = rowMetrics(ROWS - 1);
  if (!opts.hidePlayer) {
    for (let l = 0; l < LANES; l++) {
      const cx = laneX(ROWS - 1, l);
      const isPlayer = state.playerLane === l;
      const crashBlink = state.phase === 'crash' && state.crashLane === l && state.blinkPhase === 0;
      const active = isPlayer && state.phase !== 'over' && !crashBlink;
      segDraw(active, () => playerCarPath(ctx, cx, pMetrics.y + 4, pMetrics.scale));
    }
  }

  // First-time cues
  const showCue = state.phase === 'play' && !state.paused && !state.movedOnce && state.cueT < 3.5 && state.blinkPhase === 0 && state.transitionPhase === 'none';
  if (showCue) {
    const pcx = laneX(ROWS - 1, state.playerLane);
    segDraw(true, () => {
      ctx.font = '900 18px ui-monospace, monospace';
      ctx.fillText('◄', pcx - 56, pMetrics.y - 6);
      ctx.fillText('►', pcx + 42, pMetrics.y - 6);
    });
  }

  // Crash starburst
  for (let l = 0; l < LANES; l++) {
    const cx = laneX(ROWS - 1, l);
    const crashingHere = state.phase === 'crash' && state.crashLane === l && state.blinkPhase === 1;
    segDraw(crashingHere, () => crashStarPath(ctx, cx, pMetrics.y - 4, 34));
  }

  // Status banner
  let msg = '';
  if (lampTest) {
    msg = '';
  } else if (state.phase === 'attract') {
    msg = state.blinkPhase === 0 ? T.startHint || '' : '';
  } else if (state.paused) {
    msg = T.pauseLabel || T.pause || 'PAUSA';
  } else if (state.phase === 'crash') {
    msg = T.crash || '';
  } else if (state.transitionPhase === 'announce') {
    msg = T.evolveBanner || '';
  } else if (state.bannerT > 0 && state.banner === 'EVOLVE') {
    msg = T.evolveBanner || '';
  }

  if (msg) {
    ctx.save();
    ctx.font = '900 12px ui-monospace, monospace';
    const tw = ctx.measureText(msg).width;
    const bw = Math.min(W - 24, tw + 22);
    const bx = (W - bw) / 2;
    const by = 40;
    const bh = 20;
    ctx.fillStyle = '#b4c19e';
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = ON;
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, by, bw, bh);
    ctx.fillStyle = ON;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(msg, W / 2, by + bh / 2 + 0.5, bw - 10);
    ctx.restore();
  }

  ctx.restore();
}
