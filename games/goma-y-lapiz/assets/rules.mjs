export const APP_VERSION = '0.1.0';
export const STORAGE_KEY = 'goma-y-lapiz:v1';

export const LOGICAL_W = 390;
export const LOGICAL_H = 600;
export const SUB = 16;

export const TICK_HZ = 120;
export const TICK_DT = 1 / TICK_HZ;
export const LIMIT_TICKS = 7200;
export const PREP_TICKS = 180;
export const MAX_STEPS_NORMAL = 12;
export const MAX_STEPS_FAST = 24;
export const MAX_ACCUM_MS = 100;

export const SEG_SIZE = 12;
export const ERASER_RADIUS = 15;
export const ERASER_RADIUS_SQ = ERASER_RADIUS * ERASER_RADIUS;

export const INK_SPEED_SUB = 4;
export const GRAVITY_SUB = 1;
export const MAX_FALL_SUB = 64;
export const INK_HALF_W = 6;
export const INK_HEIGHT = 22;
export const INK_MAX_STEP = 6;
export const INK_PIT_FAIL = 24;
export const INK_WORRY_TICKS = 360;

export const ROCK_W = 72;
export const ROCK_H = 36;
export const ROCK_START_OFFSET = 108;

export const BRIDGE_W = 96;
export const BRIDGE_SEG_COUNT = 8;
export const SPIKE_OFFSETS = [-36, -12, 12, 36];
export const SPIKE_HIT_HALF_W = 7;
export const SPIKE_HIT_TOP = 20;
export const SPIKE_HIT_BOTTOM = 2;

export const PULLEY_SEG_COUNT = 6;
export const PULLEY_OFFSET_X = 66;
export const PULLEY_MAX_LIFT = 48;
export const PULLEY_WEIGHT_SIZE = 24;
export const PULLEY_WEIGHT_TOP_OFFSET = 108;

export const REDRAW_MAX_CHARGES = 2;
export const REDRAW_WARN_TICKS = 240;
export const REDRAW_SAFE_DIST = 36;

export const DOG_START_X = 78;
export const DOG_TRACK_Y = 396;
export const DOG_TRACK_MIN_X = 54;
export const DOG_TRACK_MAX_X = 330;
export const DOG_SPEED_SUB = 12;
export const DOG_CAPTURE_DIST = 18;
export const DOG_WAG_TICKS = 30;
export const DOG_SHARPEN_TICKS = 96;
export const PENCIL_ESCAPE_START_X = 240;
export const PENCIL_ESCAPE_END_X = 306;
export const PENCIL_ESCAPE_SPEED_SUB = 4;
export const PENCIL_BASE_LEN = 92;
export const PENCIL_SHRINK = 12;
export const PENCIL_STUB_LEN = 20;

export const LOCK_HALF_W = 10;
export const LOCK_HEIGHT = 48;
export const ROPE_SEG_COUNT = 3;
export const ROPE_FADE_MS = 300;
export const POINTER_OFFSET_CSS_PX = 48;
export const TOTAL_LEVELS = 6;
export const MAX_STARS = TOTAL_LEVELS * 3;

export const ROWS = Object.freeze([
  Object.freeze({ index: 0, label: 'A', y: 156, startX: 42, endX: 348, dir: 1 }),
  Object.freeze({ index: 1, label: 'B', y: 324, startX: 348, endX: 42, dir: -1 }),
  Object.freeze({ index: 2, label: 'C', y: 492, startX: 42, endX: 348, dir: 1 }),
]);

export const PALETTE = Object.freeze({
  paper: '#FFFDF3',
  paperShadow: '#E7E0CA',
  grid: '#DCE8ED',
  margin: '#EAB9B7',
  ink: '#214C80',
  inkLight: '#4779A8',
  graphite: '#464441',
  graphiteSoft: '#817D76',
  eraserPink: '#ED899A',
  eraserBlue: '#5284B5',
  eraserStroke: '#343B4B',
  pencil: '#E8B844',
  wood: '#C9905D',
  metal: '#7E929C',
  danger: '#C83C36',
  star: '#D89C24',
  text: '#25364A',
  desk: '#D8C5A6',
});

export function toSub(val) {
  return Math.round(val * SUB);
}

export function fromSub(sub) {
  return sub / SUB;
}

export function clamp(val, min, max) {
  return val < min ? min : val > max ? max : val;
}

export function getStars(remaining, budget) {
  if (budget <= 0) return 1;
  if (remaining * 100 >= budget * 40) return 3;
  if (remaining * 100 >= budget * 20) return 2;
  return 1;
}

export function getPercent(remaining, budget) {
  if (budget <= 0) return 0;
  return Math.floor((clamp(remaining, 0, budget) * 100) / budget);
}

export function getEraserDimensions(remaining, budget) {
  const ratio = budget > 0 ? clamp(remaining, 0, budget) / budget : 0;
  return {
    width: 18 + 32 * ratio,
    height: 16 + 14 * ratio,
    ratio,
  };
}

export function createRng(seed = 1) {
  let state = (seed >>> 0) || 1;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return ((state >>> 0) / 4294967296);
  };
}
