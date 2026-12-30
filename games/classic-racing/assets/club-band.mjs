import { createBandKit } from './band-kit.mjs';

const BAR = 16;
export const clubSteps = ({ chords }) => chords.length * BAR;

export function createClubBand(AC, tune) {
  const { step: STEP, level, chords, lead, bass, comp, arp, pads, drums, voices, duck: pumping } = tune;
  const { open, hiss, drop, synth, duck, dip, stop } = createBandKit(AC, { level, echo: STEP * 3 });
  let desk = null;

  const KIT = {
    kick(t0) {
      drop(170, 44, 0.24, 0.74, t0, desk.out);
      hiss('lowpass', 3000, 0.012, 0.2, t0, desk.out);
      duck(t0, ...pumping);
    },
    snare(t0, soft) {
      const vol = soft ? 0.22 : 1;
      hiss('bandpass', 2100, 0.15, 0.42 * vol, t0, desk.out);
      drop(230, 160, 0.09, 0.26 * vol, t0, desk.out);
    },
    clap(t0) {
      for (const late of [0, 0.01, 0.021]) hiss('bandpass', 1400, 0.03 + late * 6, 0.34, t0 + late, desk.out);
    },
    open: (t0) => hiss('highpass', 7400, 0.12, 0.13, t0, desk.left),
    hat: (t0, soft) => hiss('highpass', 9200, 0.03, soft ? 0.04 : 0.08, t0, desk.right),
  };

  function playDrums(bar, pos, t0) {
    const filling = bar === chords.length - 1 && pos >= 8;
    for (const [name, pattern] of Object.entries(drums)) {
      const key = pattern[pos];
      if (key === '.' || (name === 'fill' && !filling)) continue;
      KIT[name === 'fill' ? 'snare' : name](t0, key === 'o' || name === 'fill');
    }
  }

  function playBass(bar, pos, t0) {
    for (const [at, up, length, voice] of bass) {
      if (at === pos) synth(voices[voice], chords[bar][0] + up, t0, length * STEP * 1.1, [desk.pump]);
    }
  }

  function playChord(voice, bar, t0, dur, outs) {
    chords[bar].slice(1).forEach((midi, i) => synth(voice, midi, t0, dur, [outs[i % outs.length]]));
  }

  function playKeys(bar, pos, t0) {
    if (comp[bar % comp.length][pos] === 'x') playChord(voices.comp, bar, t0, voices.comp.length, [desk.left, desk.right]);
    if (pads && pos === 0) playChord(voices.pad, bar, t0, STEP * BAR, [desk.pump]);
  }

  function playArp(bar, pos, t0) {
    if (!arp.length) return;
    synth(voices.arp, chords[bar][1 + arp[pos % arp.length]] + 12, t0, STEP * 1.2, [pos % 2 ? desk.left : desk.right]);
  }

  function playLead(bar, pos, t0) {
    const note = lead[bar].find(([at]) => at === pos);
    if (note) synth(voices.lead, note[1], t0, note[2] * STEP + 0.12, [desk.out, desk.echo]);
  }

  function play(step, t0) {
    desk = open();
    const bar = Math.floor(step / BAR) % chords.length;
    const pos = step % BAR;
    for (const part of [playDrums, playBass, playKeys, playArp, playLead]) part(bar, pos, t0);
  }

  return { play, dip, stop };
}
