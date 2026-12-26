// Sixteen-bit band: FM lead, electric piano, slap bass and low-rate sampled-style drums.
import { COAST_TUNE, FM_VOICES } from './music.mjs';
import { createBandKit, mtof } from './band-kit.mjs';

const BAR = 16;
const { step: STEP, chords, lead, bass, piano, drums } = COAST_TUNE;
export const COAST_STEPS = chords.length * BAR;
const LEVEL = 0.34;

export function createFmBand(AC) {
  const { open, track, pluck, hiss, drop, stop } = createBandKit(AC, { level: LEVEL, echo: STEP * 3 });
  let desk = null;

  function sustain(vol, attack, t0, end) {
    const g = AC.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + attack);
    g.gain.setTargetAtTime(vol * 0.72, t0 + attack, 0.09);
    g.gain.setTargetAtTime(0.0001, end - 0.05, 0.016);
    return g;
  }

  function vibrato(params, t0, end) {
    const lfo = AC.createOscillator();
    const depth = AC.createGain();
    lfo.frequency.value = 5.6;
    depth.gain.setValueAtTime(0, t0 + 0.18);
    depth.gain.linearRampToValueAtTime(16, t0 + 0.4);
    lfo.connect(depth);
    for (const param of params) depth.connect(param);
    track(lfo, [depth], t0, end);
  }

  function fm(voice, midi, t0, dur, outs, shape = pluck) {
    const freq = mtof(midi);
    const end = t0 + dur;
    const carrier = AC.createOscillator();
    const mod = AC.createOscillator();
    const depth = AC.createGain();
    const g = shape(voice.vol, voice.attack, t0, end);
    carrier.frequency.value = freq;
    carrier.detune.value = voice.detune || 0;
    mod.frequency.value = freq * voice.ratio;
    depth.gain.setValueAtTime(freq * voice.ratio * voice.index, t0);
    depth.gain.setTargetAtTime(freq * voice.ratio * voice.settle, t0, 0.07);
    mod.connect(depth);
    depth.connect(carrier.frequency);
    carrier.connect(g);
    for (const out of outs) g.connect(out);
    if (shape === sustain && dur > 0.4) vibrato([carrier.detune, mod.detune], t0, end + 0.05);
    track(carrier, [g], t0, end + 0.05);
    track(mod, [depth], t0, end + 0.05);
  }

  const KIT = {
    kick(t0) {
      drop(170, 48, 0.17, 0.42, t0, desk.out);
      hiss('lowpass', 2500, 0.015, 0.12, t0, desk.out);
    },
    snare(t0, ghost) {
      const vol = ghost ? 0.2 : 1;
      hiss('bandpass', 2300, 0.16, 0.3 * vol, t0, desk.out);
      drop(240, 170, 0.09, 0.16 * vol, t0, desk.out);
    },
    hat: (t0) => hiss('highpass', 7500, 0.04, 0.05, t0, desk.right),
    shaker: (t0, soft) => hiss('bandpass', 5600, 0.05, soft ? 0.018 : 0.04, t0, desk.left),
    conga: (t0, _, key) => drop(key === 'h' ? 360 : 240, key === 'h' ? 310 : 200, 0.13, 0.1, t0, key === 'h' ? desk.left : desk.right),
    crash: (t0) => hiss('highpass', 4200, 0.48, 0.12, t0, desk.out),
  };

  function playDrums(bar, pos, t0) {
    const filling = bar % 8 === 7;
    for (const [name, pattern] of Object.entries(drums)) {
      const key = pattern[pos];
      if (key === '.' || (name === 'fill' && !filling)) continue;
      KIT[name === 'fill' ? 'conga' : name](t0, key === 'o', key);
    }
    if (pos === 0 && bar % 8 === 0) KIT.crash(t0);
  }

  function playBass(bar, pos, t0) {
    const root = chords[bar][0];
    for (const [at, up, length] of bass) {
      if (at === pos) fm(up === 12 ? FM_VOICES.pop : FM_VOICES.bass, root + up, t0, length * STEP + 0.05, [desk.out]);
    }
    if (pos === 14) fm(FM_VOICES.bass, chords[(bar + 1) % chords.length][0] - 1, t0, STEP * 1.6, [desk.out]);
  }

  function playPiano(bar, pos, t0) {
    const hit = piano.find(([at]) => at === pos);
    if (!hit) return;
    chords[bar].slice(1).forEach((note, i) => {
      const out = [i % 2 ? desk.right : desk.left];
      fm(FM_VOICES.piano, note, t0, hit[1] * STEP + 0.12, out);
      fm(FM_VOICES.tine, note, t0, 0.14, out);
    });
  }

  function playLead(bar, pos, t0) {
    const note = lead[bar].find(([at]) => at === pos);
    if (!note) return;
    const dur = note[2] * STEP;
    fm(FM_VOICES.lead, note[1], t0, dur, [desk.out, desk.echo], sustain);
    fm(FM_VOICES.edge, note[1], t0, dur, [desk.out], sustain);
  }

  function play(step, t0) {
    desk = open();
    const bar = Math.floor(step / BAR) % chords.length;
    const pos = step % BAR;
    playLead(bar, pos, t0);
    playPiano(bar, pos, t0);
    playBass(bar, pos, t0);
    playDrums(bar, pos, t0);
  }

  return { play, stop };
}
