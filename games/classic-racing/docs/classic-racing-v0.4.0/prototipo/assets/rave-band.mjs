// 32-bit band: four-on-the-floor kit, sequenced bass, rave stabs, arpeggio and a bright detuned lead.
import { RAVE_TUNE } from './music.mjs';
import { createBandKit, mtof } from './band-kit.mjs';

const BAR = 16;
const { step: STEP, chords, lead, bass, stabs, arp, drums } = RAVE_TUNE;
export const RAVE_STEPS = chords.length * BAR;
const LEVEL = 0.46;

const VOICES = {
  bass: { type: 'sawtooth', spread: 0, from: 1500, to: 320, q: 8, vol: 0.2 },
  sub: { type: 'sine', spread: 0, from: 400, to: 200, q: 0.5, vol: 0.13 },
  stab: { type: 'sawtooth', spread: 9, from: 5200, to: 1300, q: 3, vol: 0.14 },
  arp: { type: 'square', spread: 0, from: 4200, to: 1400, q: 5, vol: 0.07 },
  lead: { type: 'sawtooth', spread: 11, from: 7500, to: 3600, q: 2, vol: 0.27 },
};

export function createRaveBand(AC) {
  const { open, track, pluck, hiss, drop, stop } = createBandKit(AC, { level: LEVEL, echo: STEP * 3 });
  let desk = null;

  function synth({ type, spread, from, to, q, vol }, midi, t0, dur, outs) {
    const end = t0 + dur;
    const filter = AC.createBiquadFilter();
    const g = pluck(vol, 0.003, t0, end);
    filter.type = 'lowpass';
    filter.Q.value = q;
    filter.frequency.setValueAtTime(from, t0);
    filter.frequency.setTargetAtTime(to, t0, dur * 0.3);
    filter.connect(g);
    for (const out of outs) g.connect(out);
    (spread ? [-spread, spread] : [0]).forEach((cents, i) => {
      const osc = AC.createOscillator();
      osc.type = type;
      osc.frequency.value = mtof(midi);
      osc.detune.value = cents;
      osc.connect(filter);
      track(osc, i ? [] : [filter, g], t0, end + 0.03);
    });
  }

  const KIT = {
    kick(t0) {
      drop(210, 46, 0.22, 0.72, t0, desk.out);
      hiss('lowpass', 3200, 0.012, 0.25, t0, desk.out);
    },
    clap(t0) {
      for (const late of [0, 0.011, 0.023]) hiss('bandpass', 1500, 0.03 + late * 5, 0.42, t0 + late, desk.out);
    },
    snare: (t0, soft) => hiss('bandpass', 2400, 0.08, soft ? 0.12 : 0.3, t0, desk.out),
    open: (t0) => hiss('highpass', 7200, 0.13, 0.2, t0, desk.out),
    hat: (t0, soft) => hiss('highpass', 9000, 0.03, soft ? 0.05 : 0.1, t0, desk.right),
    crash: (t0) => hiss('highpass', 4000, 0.49, 0.18, t0, desk.out),
  };

  function playDrums(bar, pos, t0) {
    const filling = bar % 8 === 7 && pos >= 8;
    for (const [name, pattern] of Object.entries(drums)) {
      const key = pattern[pos];
      if (key === '.' || (name === 'fill') !== (filling && name !== 'hat' && name !== 'open')) continue;
      KIT[name === 'fill' ? 'snare' : name](t0, key === 'o');
    }
    if (pos === 0 && bar % 4 === 0) KIT.crash(t0);
  }

  function playBass(bar, pos, t0) {
    const note = bass.find(([at]) => at === pos);
    if (!note) return;
    synth(VOICES.bass, chords[bar][0] + note[1], t0, STEP * 1.25, [desk.out]);
    if (!note[1]) synth(VOICES.sub, chords[bar][0], t0, STEP * 1.5, [desk.out]);
  }

  function playStabs(bar, pos, t0) {
    if (stabs[bar % 2][pos] !== 'x') return;
    chords[bar].slice(1).forEach((midi, i) => synth(VOICES.stab, midi, t0, 0.2, [i % 2 ? desk.right : desk.left]));
  }

  function playArp(bar, pos, t0) {
    if (bar < 4) return;
    synth(VOICES.arp, chords[bar][1 + arp[pos % arp.length]] + 12, t0, STEP * 0.9, [pos % 2 ? desk.left : desk.right]);
  }

  function playLead(bar, pos, t0) {
    const note = lead[bar].find(([at]) => at === pos);
    if (note) synth(VOICES.lead, note[1], t0, note[2] * STEP + 0.09, [desk.out, desk.echo]);
  }

  function play(step, t0) {
    desk = open();
    const bar = Math.floor(step / BAR) % chords.length;
    const pos = step % BAR;
    for (const part of [playDrums, playBass, playStabs, playArp, playLead]) part(bar, pos, t0);
  }

  return { play, stop };
}
