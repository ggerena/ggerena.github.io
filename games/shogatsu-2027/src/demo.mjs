import { SNOW_TELL, BELL, bellZone } from './microgames.mjs';
import { KITE, SOBA_GOAL } from './microgames-extra.mjs';

const HIT_AT = 400;
const SHOW_AT = 200;
const RISE_MS = 450;
const ramp = (t, from, ms) => Math.min(1, Math.max(0, (t - from) / ms));

function volley(s, t) {
  const [hitAt] = s.impacts;
  const now = hitAt - HIT_AT + t;
  if (t < HIT_AT) return { t: now };
  return { t: now, hits: s.hits + 1, next: 1, impacts: [hitAt, Infinity], hitAt, swingAt: hitAt, comboAt: hitAt };
}

function bellHold(s) {
  const { rise } = BELL[s.level - 1];
  let t = s.center * rise;
  for (let i = 0; i < 6; i += 1) {
    const { from, to } = bellZone({ ...s, t });
    t = ((from + to) / 2) * rise;
  }
  return t;
}

const DEMOS = {
  mochi(s, t) {
    const { start, open } = s.beats.reduce((last, open) => ({ start: last.start + last.open.ms, open }), { start: 0, open: { ms: 0 } });
    if (t < SHOW_AT) return { t: start - 1 };
    const down = ramp(t, SHOW_AT, HIT_AT - SHOW_AT);
    return {
      t: start + Math.min(open.ms - 1, t - SHOW_AT),
      strike: down < 1 ? down : 1 - ramp(t, HIT_AT + 120, 200),
      outcome: down < 1 ? null : 'win',
      age: Math.max(0, t - HIT_AT),
    };
  },
  snow: (s, t) => ({ balls: [{ oni: 1, from: 0, to: 0, age: Math.min(SNOW_TELL - 1, t), flight: 1 }] }),
  bell(s, t) {
    const full = bellHold(s);
    const held = Math.min(full, Math.max(0, t - SHOW_AT));
    return { holding: t >= SHOW_AT && held < full, held, t: held };
  },
  kite(s, t) {
    const k = ramp(t, 0, RISE_MS);
    const wave = (Math.max(0, t - RISE_MS) / 1000) * Math.PI * 2;
    const rising = Math.cos(wave) > 0;
    return {
      height: s.center * k + 0.1 * Math.sin(wave),
      holding: rising,
      speed: rising ? 0.6 : -0.6,
      good: KITE[s.level - 1].goal * ramp(t, RISE_MS - 60, 1000),
    };
  },
  soba: (s, t) => ({ pulled: SOBA_GOAL[s.level - 1] * ramp(t % 900, 60, 600), grab: { x: 0, y: 0 } }),
  hanetsuki: volley,
  boss: volley,
};

export const demoOf = (s, t) => ({ ...s, age: 0, ...DEMOS[s.id]?.(s, t) });
