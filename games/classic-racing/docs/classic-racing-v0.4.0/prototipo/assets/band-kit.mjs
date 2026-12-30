// Shared mixing desk, envelopes and percussion for the 16-bit and 32-bit bands.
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
    return { out, glue, echo, repeat, ...pans };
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

  return { open, track, pluck, hiss, drop, stop };
}
