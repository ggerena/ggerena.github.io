import { px } from './eight-bit-world.mjs';

export const CAR_W = 54;
export const CAR_H = 25;
const CELL = 2;

// k tyre, w/h tyre shine, o body, y helmet, r/d wing, b/p/t/c details, s gearbox
const CAR_STRAIGHT = [
  '.........................bbbb.........................',
  '.......................bbbbbbbb.......................',
  '.......................bbbbbbbb.......................',
  '.......kkkkkk........ccbyyyyyybcc........kkkkkk.......',
  '.......kkkkkk.......rccbyyyyyybccr.......kkkkkk.......',
  '.......kwwwwkppooooorccbyyyyyybccroooooppkwwwwk.......',
  '.......kkkkkkppooooorccbyyyyyybccroooooppkkkkkk.......',
  '.......kkkkorrooooooroooyyyyyyoooroooooorrokkkk.......',
  '.......kkkkorroooooooooooooooooooooooooorrokkkk.......',
  '.......koooorrrrrrrrrrrrrrrrrrrrrrrrrrrrrrooook.......',
  '........oooorrddddddddddddddddddddddddddrroooo........',
  'kkkkkkkkkkkkrrddddddddddddddddddddddddddrrkkkkkkkkkkkk',
  'kkkkkkkkkkkkrrdddddddddddrrrrdddddddddddrrkkkkkkkkkkkk',
  'kwwwwwwwwwwkrrdddddddddddrrrrdddddddddddrrkwwwwwwwwwwk',
  'kkkkkkkkkkkkrrppppppppppprrrrppppppppppprrkkkkkkkkkkkk',
  'kkkkkkkkkkkkpttttttppttpprrrrppttppttttttpkkkkkkkkkkkk',
  'kkkkkkkkkkkkpttttttppttpprrrrppttppttttttpkkkkkkkkkkkk',
  'kkkkkkkkkkkkpttttttppttssssssssttppttttttpkkkkkkkkkkkk',
  'kkkkkkkkkkkkpppppppppttssssssssttpppppppppkkkkkkkkkkkk',
  'kkkkkkkkkkkkpppppppppttsttttttsttpppppppppkkkkkkkkkkkk',
  'khhhhhhhhhhkpttttttppttsttbbttsttppttttttpkhhhhhhhhhhk',
  'kkkkkkkkkkkkpttbbbbbbttsttbbttsttbbbbbbttpkkkkkkkkkkkk',
  'kkkkkkkkkkkkpttbbbbbbttsttttttsttbbbbbbttpkkkkkkkkkkkk',
  'kkkkkkkkkkkkpppbbbbbbttssssssssttbbbbbbpppkkkkkkkkkkkk',
  'kkkkkkkkkkkk..............................kkkkkkkkkkkk',
];

const CAR_RIGHT = [
  '..........................bbbb........................',
  '........................bbbbbbbb......................',
  '........................bbbbbbbb......................',
  '........................byyyyyybccccc.................',
  '...............kkkkkk...byyyyyyyycccc.................',
  '...............kkkkkkpppbyyyyyyyyccccpppp....kkkkkkkk.',
  '...............kwwwwoooobyyyyyyyyccccorrrrrrrkkkkkktt.',
  '...............kkkkkooooooooooooooorrrrrrrrrrkwwwwktt.',
  '..........rrr..kkkkkooooooooooooooorrrrrrooo.kkkkkktt.',
  '..........rrr.......ooooooooooooooorrrrrrooo.kkkkkktt.',
  '..........rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrooo.kkkkkktt.',
  '..........rrrddddddddddddddddddddddrrrrrr....kkkkkkkk.',
  'kkkkkkkkkkkkrdddddddddrrrrdddddddddrrrrkkkkkkkkkkkkkkk',
  'kkkkkkkkkkkkrdddddddddrrrrdddddddddrrrrkkkkkkkkkkkkttt',
  'kwwwwwwwwwwkrppppppppprrrrppppppppprrrrkwwwwwwwwwwkttt',
  'kkkkkkkkkkkkppptttttpprrrrpppppttttrrrrkkkkkkkkkkkkttt',
  'kkkkkkkkkkkkppptttttpprrrrpppppttttttppkkkkkkkkkkkkttt',
  'kkkkkkkkkkkkppptttttsssssssssppttttttppkkkkkkkkkkkkttt',
  'kkkkkkkkkkkkppppppppsssssssssppppppppppkkkkkkkkkkkkttt',
  'kkkkkkkkkkkkppppppppsttttttssppppppppppkkkkkkkkkkkkttt',
  'khhhhhhhhhhkppppppppsttbbttssppttttttppkhhhhhhhhhhkttt',
  'kkkkkkkkkkkkppbbbbbbsttbbttssppbbbbbbbpkkkkkkkkkkkkttt',
  'kkkkkkkkkkkkppbbbbbbsttttttssppbbbbbbbpkkkkkkkkkkkkttt',
  'kkkkkkkkkkkkppbbbbbbsssssssssppbbbbbbbpkkkkkkkkkkkkttt',
  'kkkkkkkkkkkk........sssssssss..........kkkkkkkkkkkkkkk',
];

const BASE = {
  k: '#000000', w: '#f0f0f0', h: '#6a6a6a', o: '#ff8c00', y: '#fff000', r: '#ff1010', d: '#980000',
  b: '#0818ff', p: '#7010a0', t: '#009090', c: '#00c8d8', s: '#a8a8a8',
};
const PLAYER = { ...BASE, o: '#f6ead0', r: '#e63946', d: '#b32330', p: '#e63946', t: '#b32330' };
const LAMPS = [-25, -15, 9, 19];
const RIVALS = [
  { ...BASE, o: '#ffd23f', r: '#ff8c00', d: '#b04800' },
  { ...BASE, o: '#2870f0', y: '#ffffff', r: '#ffd23f', d: '#a07800', b: '#e01818' },
  { ...BASE, o: '#e8e8e8', y: '#ff3030', r: '#18b050', d: '#0a6a30' },
];

function toRuns(rows) {
  return rows.flatMap((row, y) => [...row.matchAll(/([a-z])\1*/g)].map((m) => ({ x: m.index, y, w: m[0].length, key: m[1] })));
}

const mirror = (rows) => rows.map((row) => [...row].reverse().join(''));
const POSES = { '-1': toRuns(mirror(CAR_RIGHT)), 0: toRuns(CAR_STRAIGHT), 1: toRuns(CAR_RIGHT) };

function drawCar(ctx, x, y, scale, pose, palette) {
  const cell = CELL * scale;
  const left = x - (CAR_W * cell) / 2;
  const top = y - (CAR_H * cell) / 2;
  px(ctx, left + cell, top + (CAR_H - 1) * cell, (CAR_W - 2) * cell, 2 * cell, '#303030');
  for (const run of POSES[pose]) {
    const x0 = Math.round(left + run.x * cell);
    const y0 = Math.round(top + run.y * cell);
    const w = Math.round(left + (run.x + run.w) * cell) - x0;
    px(ctx, x0, y0, w, Math.round(top + (run.y + 1) * cell) - y0, palette[run.key]);
  }
}

export function drawPixelRival(ctx, x, y, scale, color, pose = 0) {
  drawCar(ctx, x, y, scale, pose, RIVALS[(color || 0) % RIVALS.length]);
}

export function drawPixelPlayer(ctx, x, y, pose = 0) {
  drawCar(ctx, x, y, 1, pose, PLAYER);
  px(ctx, x - 28, y + 3, 56, 10, '#101014');
  for (const lamp of LAMPS) px(ctx, x + lamp, y + 5, 6, 6, '#ff6a50');
}

export function drawSmoke(ctx, x, y, clock) {
  const puff = Math.floor(clock * 14) % 3;
  for (const side of [-1, 1]) {
    px(ctx, x + side * (46 + puff * 4) - 5, y - puff * 3, 10 + puff * 2, 7 + puff, '#d8dce4');
  }
}

export function drawPixelCoin(ctx, x, y, sc, clock) {
  const spin = Math.abs(Math.cos(clock * 7 + x * 0.02));
  const h = Math.max(7, 18 * sc);
  const w = Math.max(7, h * (0.3 + 0.55 * spin));
  px(ctx, x - w / 2 - 1, y - h / 2 - 1, w + 2, h + 2, '#8a5a00');
  px(ctx, x - w / 2, y - h / 2, w, h, '#ffd23f');
  px(ctx, x - w * 0.3, y - h * 0.3, w * 0.25, h * 0.6, '#fff6b0');
  px(ctx, x + w * 0.2, y - h * 0.3, w * 0.2, h * 0.6, '#e0a500');
}

export function drawExplosion(ctx, x, y, sc, blink) {
  const r = 30 * sc;
  const colors = blink === 0 ? ['#ff4d4d', '#ffd23f'] : ['#ffb300', '#fff6b0'];
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const len = i % 2 === 0 ? r : r * 0.62;
    px(ctx, x + Math.cos(a) * len * 0.55 - 4 * sc, y + Math.sin(a) * len * 0.45 - 4 * sc, 8 * sc, 8 * sc, colors[i % 2]);
  }
  px(ctx, x - 12 * sc, y - 10 * sc, 24 * sc, 20 * sc, colors[0]);
  px(ctx, x - 6 * sc, y - 5 * sc, 12 * sc, 10 * sc, colors[1]);
  px(ctx, x - 3 * sc, y - 3 * sc, 6 * sc, 6 * sc, '#ffffff');
}
