import { BAND_MAX, BAND_STEP, CHORD, GOOD, MAX_FAILS, PASS, PERFECT, STRAY_COST } from './rules.mjs';

const WANTED = { L: 'peak', R: 'tunnel', C: 'diamond' };

const newStats = () => ({
  perfect: 0, good: 0, bad: 0, strays: 0, streak: 0, best: 0, fails: 0, band: 0, over: false,
  missed: { peak: 0, tunnel: 0, diamond: 0 },
});

const countHits = (s) => s.perfect + s.good;

function fail(game, o, why) {
  const s = game.stats;
  o.state = 'miss';
  s.bad += 1;
  s.missed[o.type] += 1;
  s.fails += 1;
  s.streak = 0;
  const lost = s.band > 0;
  if (lost) s.band -= 1;
  if (s.fails >= MAX_FAILS) s.over = true;
  game.events.push({ kind: 'fail', o, why, lost });
}

function hit(game, o, t) {
  const s = game.stats;
  const delta = t - o.t;
  const perfect = Math.abs(delta) <= PERFECT;
  o.state = 'hit';
  s[perfect ? 'perfect' : 'good'] += 1;
  s.fails = 0;
  s.streak += 1;
  s.best = Math.max(s.best, s.streak);
  const joined = s.streak % BAND_STEP === 0 && s.band < BAND_MAX;
  if (joined) s.band += 1;
  game.events.push({ kind: 'hit', o, perfect, delta, joined });
}

function stray(game, side, t) {
  game.stats.strays += 1;
  game.lastStray = { side, t };
  game.events.push({ kind: 'stray', side });
}

function nearest(chart, t) {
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

function pressDiamond(game, o, side, t) {
  if (side === 'C') hit(game, o, t);
  else if (pairsWith(game.lastStray, side, t)) {
    game.stats.strays -= 1;
    game.lastStray = null;
    hit(game, o, t);
  } else game.pending = { o, side, t };
}

function pressPending(game, side, t) {
  if (!pairsWith(game.pending, side, t)) {
    stray(game, side, t);
    return;
  }
  const { o, t: first } = game.pending;
  game.pending = null;
  hit(game, o, first);
}

function pressEmpty(game, side, t) {
  if (pairsWith(game.lastStray, side, t)) game.lastStray = null;
  else stray(game, side, t);
}

function tick(game, t) {
  if (game.pending && t - game.pending.t > CHORD) {
    const { o } = game.pending;
    game.pending = null;
    fail(game, o, 'half');
  }
  for (const o of game.chart) {
    if (game.stats.over || o.t + GOOD >= t) break;
    if (!o.state && game.pending?.o !== o) fail(game, o, 'late');
  }
}

function pressObstacle(game, side, t) {
  const o = nearest(game.chart, t);
  if (!o) pressEmpty(game, side, t);
  else if (o.type === 'diamond') pressDiamond(game, o, side, t);
  else if (WANTED[side] === o.type) hit(game, o, t);
  else fail(game, o, 'wrong');
}

function press(game, side, t) {
  if (game.stats.over) return;
  tick(game, t);
  if (game.stats.over) return;
  if (game.pending) pressPending(game, side, t);
  else pressObstacle(game, side, t);
}

function accuracy({ chart, stats }, final) {
  const judged = final ? chart.length : countHits(stats) + stats.bad;
  const base = judged + stats.strays * STRAY_COST;
  return base ? countHits(stats) / base : 1;
}

export function createJudge(chart) {
  const game = { chart, stats: newStats(), events: [], pending: null, lastStray: null };
  return {
    stats: game.stats,
    press: (side, t) => press(game, side, t),
    tick: (t) => tick(game, t),
    accuracy: (final = false) => accuracy(game, final),
    hits: () => countHits(game.stats),
    won: () => !game.stats.over && accuracy(game, true) >= PASS,
    drain: () => game.events.splice(0),
  };
}
