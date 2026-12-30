export const mtof = (m) => 440 * 2 ** ((m - 69) / 12);

function crunchyNoise(AC) {
  const buffer = AC.createBuffer(1, Math.floor(AC.sampleRate * 0.5), AC.sampleRate);
  const data = buffer.getChannelData(0);
  const hold = Math.max(1, Math.round(AC.sampleRate / 16000));
  for (let i = 0; i < data.length; i++) {
    data[i] = i % hold ? data[i - 1] : Math.round((Math.random() * 2 - 1) * 32) / 32;
  }
  return buffer;
}

export function createBandKit(AC, { level, echo: echoTime }) {
  const live = new Set();
  const noise = crunchyNoise(AC);
  let desk = null;

  function buildDesk() {
    const out = AC.createGain();
    const glue = AC.createDynamicsCompressor();
    const echo = AC.createDelay(1);
    const repeat = AC.createGain();
    out.gain.value = level;
    glue.threshold.value = -14;
    glue.ratio.value = 3;
    echo.delayTime.value = echoTime;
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
    const pump = AC.createGain();
    pump.connect(out);
    return { out, glue, echo, repeat, pump, ...pans };
  }

  function open() {
    desk ||= buildDesk();
    return desk;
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

  function synth({ type, spread, from, to, q, vol, attack = 0.003 }, midi, t0, dur, outs) {
    const end = t0 + dur;
    const filter = AC.createBiquadFilter();
    const g = pluck(vol, attack, t0, end);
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

  function duck(t0, depth, length) {
    const { gain } = desk.pump;
    gain.setValueAtTime(depth, t0);
    gain.linearRampToValueAtTime(1, t0 + length);
  }

  function dip(share, seconds) {
    if (!desk) return;
    const { gain } = desk.out;
    const now = AC.currentTime;
    gain.setValueAtTime(level * share, now);
    gain.setValueAtTime(level * share, now + seconds * 0.6);
    gain.linearRampToValueAtTime(level, now + seconds);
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

  return { open, track, pluck, hiss, drop, synth, duck, dip, stop };
}
