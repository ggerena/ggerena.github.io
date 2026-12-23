// Sixteen-bit band: FM lead, electric piano, slap bass and low-rate sampled-style drums.
import { COAST_TUNE, FM_VOICES } from './music.mjs';

const mtof = (m) => 440 * 2 ** ((m - 69) / 12);
const BAR = 16;
const { step: STEP, chords, lead, bass, piano, drums } = COAST_TUNE;
export const COAST_STEPS = chords.length * BAR;
const LEVEL = 0.34;

function crunchyNoise(AC) {
  const buffer = AC.createBuffer(1, Math.floor(AC.sampleRate * 0.5), AC.sampleRate);
  const data = buffer.getChannelData(0);
  const hold = Math.max(1, Math.round(AC.sampleRate / 16000));
  for (let i = 0; i < data.length; i++) {
    data[i] = i % hold ? data[i - 1] : Math.round((Math.random() * 2 - 1) * 32) / 32;
  }
  return buffer;
}

export function createFmBand(AC) {
  const live = new Set();
  const noise = crunchyNoise(AC);
  let desk = null;

  function openDesk() {
    const out = AC.createGain();
    const glue = AC.createDynamicsCompressor();
    const echo = AC.createDelay(1);
    const repeat = AC.createGain();
    out.gain.value = LEVEL;
    glue.threshold.value = -14;
    glue.ratio.value = 3;
    echo.delayTime.value = STEP * 3;
    repeat.gain.value = 0.24;
    echo.connect(repeat);
    repeat.connect(echo);
    repeat.connect(out);
    out.connect(glue);
    glue.connect(AC.destination);
    const pans = Object.fromEntries([['left', -0.45], ['right', 0.45]].map(([name, pan]) => {
      const node = AC.createStereoPanner();
      node.pan.value = pan;
      node.connect(out);
      return [name, node];
    }));
    return { out, glue, echo, repeat, ...pans };
  }

  function track(source, nodes, t0, end) {
    live.add(source);
    source.onended = () => {
      live.delete(source);
      for (const node of [source, ...nodes]) node.disconnect();
    };
    source.start(t0);
    source.stop(end);
  }

  function pluck(vol, attack, t0, end) {
    const g = AC.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, end);
    return g;
  }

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

  function hiss(type, freq, dur, vol, t0, out) {
    const source = AC.createBufferSource();
    const filter = AC.createBiquadFilter();
    const g = pluck(vol, 0.002, t0, t0 + dur);
    source.buffer = noise;
    filter.type = type;
    filter.frequency.value = freq;
    source.connect(filter);
    filter.connect(g);
    g.connect(out);
    track(source, [filter, g], t0, t0 + dur + 0.02);
  }

  function drop(from, to, dur, vol, t0, out) {
    const osc = AC.createOscillator();
    const g = pluck(vol, 0.002, t0, t0 + dur);
    osc.frequency.setValueAtTime(from, t0);
    osc.frequency.exponentialRampToValueAtTime(to, t0 + dur * 0.6);
    osc.connect(g);
    g.connect(out);
    track(osc, [g], t0, t0 + dur + 0.02);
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
    desk ||= openDesk();
    const bar = Math.floor(step / BAR) % chords.length;
    const pos = step % BAR;
    playLead(bar, pos, t0);
    playPiano(bar, pos, t0);
    playBass(bar, pos, t0);
    playDrums(bar, pos, t0);
  }

  function stop(instant = false) {
    if (!desk) return;
    const closing = desk;
    const close = () => Object.values(closing).forEach((node) => node.disconnect());
    const now = AC.currentTime;
    desk = null;
    for (const source of live) source.stop(now + 0.05);
    if (instant) {
      close();
      return;
    }
    const timer = AC.createConstantSource();
    timer.offset.value = 0;
    timer.connect(closing.out);
    timer.onended = () => {
      timer.disconnect();
      close();
    };
    closing.out.gain.setTargetAtTime(0, now, 0.008);
    timer.start(now);
    timer.stop(now + 0.06);
  }

  return { play, stop };
}
