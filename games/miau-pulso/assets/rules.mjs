export const APP_VERSION = '0.1.2';
export const PERFECT = 0.055;
export const GOOD = 0.135;
export const CHORD = 0.08;
export const PASS = 0.7;
export const MAX_FAILS = 4;
export const BAND_STEP = 8;
export const BAND_MAX = 4;
export const STRAY_COST = 0.5;

const SYMBOL = { '^': 'peak', n: 'tunnel', o: 'diamond' };
const WANTED = { L: 'peak', R: 'tunnel', C: 'diamond' };

export const TRACKS = [
  {
    id: 'patitas',
    bpm: 96,
    bars: [
      '....^...', '^...n...', 'n...^...', '^.^.n...',
      'n.n.^...', '^...n.n.', '^.n.^.n.', '^.^.n.n.',
      'n...^...', '^.n.n.^.', '^.^.n.^.', 'n.n.^.n.',
      '^.n.^.^.', 'n.^.n.n.', '^.^.n.n.', '^.n.^...',
    ],
  },
  {
    id: 'bigotes',
    bpm: 120,
    bars: [
      '....^...', 'n...^...', 'o...n...', '^.n.o...',
      '^.n.^.n.', 'o...o...', 'n.^.n.^.', 'o...^.n.',
      '^.n.o...', 'n.^.o...', '^.n.^.o.', '..n.^.n.',
      'o...n.^.', 'n.^.n.o.', '..^.n.^.', 'o.n.^.n.',
      '^.o.n...', 'n.o.^...', '^.n.^.n.', 'o...o...',
    ],
  },
  {
    id: 'medianoche',
    bpm: 144,
    bars: [
      '....^...', 'n...^...', '^..n..^.', 'n...o...',
      'n..^..n.', '^...o...', '^..n..^.', 'n.^.n...',
      '...^..n.', '^..n..o.', '...n..^.', 'n..^..o.',
      '..^.n.^.', 'n..^..n.', 'o..^..n.', '^.n.^...',
      '...n..^.', 'n..o..^.', '...^..n.', 'o..n..^.',
      'n.^.n.^.', '^..n..o.', 'n..^..n.', '^..n..o.',
    ],
  },
];

export function buildChart(track) {
  const slot = 30 / track.bpm;
  const chart = [];
  track.bars.forEach((bar, b) => {
    [...bar].forEach((ch, i) => {
      if (SYMBOL[ch]) chart.push({ t: (b * 8 + i) * slot, type: SYMBOL[ch], bar: b, state: '', id: chart.length });
    });
  });
  return chart;
}

export const songLength = (track) => (track.bars.length * 240) / track.bpm;

export function buildDemo(track) {
  const beat = 60 / track.bpm;
  const hasDiamond = track.bars.some((bar) => bar.includes('o'));
  const steps = hasDiamond ? [[-7, 'peak'], [-5, 'tunnel'], [-3, 'diamond']] : [[-6, 'peak'], [-3, 'tunnel']];
  return steps.map(([b, type], i) => ({ t: b * beat, type, bar: 0, state: '', demo: true, id: -1 - i }));
}

export function createJudge(chart) {
  const s = { perfect: 0, good: 0, bad: 0, strays: 0, streak: 0, best: 0, fails: 0, band: 0, over: false, missed: { peak: 0, tunnel: 0, diamond: 0 } };
  let events = [];
  let pending = null;
  let lastStray = null;

  const hits = () => s.perfect + s.good;

  function fail(o, why) {
    o.state = 'miss';
    s.bad += 1;
    s.missed[o.type] += 1;
    s.fails += 1;
    s.streak = 0;
    const lost = s.band > 0;
    if (lost) s.band -= 1;
    if (s.fails >= MAX_FAILS) s.over = true;
    events.push({ kind: 'fail', o, why, lost });
  }

  function hit(o, t) {
    const delta = t - o.t;
    const perfect = Math.abs(delta) <= PERFECT;
    o.state = 'hit';
    s[perfect ? 'perfect' : 'good'] += 1;
    s.fails = 0;
    s.streak += 1;
    s.best = Math.max(s.best, s.streak);
    const joined = s.streak % BAND_STEP === 0 && s.band < BAND_MAX;
    if (joined) s.band += 1;
    events.push({ kind: 'hit', o, perfect, delta, joined });
  }

  function stray(side, t) {
    s.strays += 1;
    lastStray = { side, t };
    events.push({ kind: 'stray', side });
  }

  function nearest(t) {
    let best = null;
    for (const o of chart) {
      if (o.t - t > GOOD) break;
      if (o.state || Math.abs(o.t - t) > GOOD) continue;
      if (!best || Math.abs(o.t - t) < Math.abs(best.t - t)) best = o;
    }
    return best;
  }

  function pairsWith(prev, side, t) {
    return prev && side !== 'C' && prev.side !== 'C' && prev.side !== side && t - prev.t <= CHORD;
  }

  function pressDiamond(o, side, t) {
    if (side === 'C') return hit(o, t);
    if (pairsWith(lastStray, side, t)) {
      s.strays -= 1;
      lastStray = null;
      return hit(o, t);
    }
    pending = { o, side, t };
    return undefined;
  }

  function press(side, t) {
    if (s.over) return;
    tick(t);
    if (s.over) return;
    if (pending) {
      if (!pairsWith(pending, side, t)) return stray(side, t);
      const { o, t: first } = pending;
      pending = null;
      return hit(o, first);
    }
    const o = nearest(t);
    if (!o) {
      if (pairsWith(lastStray, side, t)) lastStray = null;
      else stray(side, t);
    } else if (o.type === 'diamond') pressDiamond(o, side, t);
    else if (WANTED[side] === o.type) hit(o, t);
    else fail(o, 'wrong');
  }

  function tick(t) {
    if (pending && t - pending.t > CHORD) {
      const { o } = pending;
      pending = null;
      fail(o, 'half');
    }
    for (const o of chart) {
      if (s.over || o.t + GOOD >= t) break;
      if (!o.state && pending?.o !== o) fail(o, 'late');
    }
  }

  function accuracy(final = false) {
    const judged = final ? chart.length : hits() + s.bad;
    const base = judged + s.strays * STRAY_COST;
    return base ? hits() / base : 1;
  }

  return {
    stats: s,
    press,
    tick,
    accuracy,
    hits,
    won: () => !s.over && accuracy(true) >= PASS,
    drain: () => { const out = events; events = []; return out; },
  };
}
