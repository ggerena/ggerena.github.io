export function ramp(from, to, n) {
  return Array.from({ length: n }, (_, i) => {
    const k = n === 1 ? 1 : i / (n - 1);
    const c = from.map((v, j) => Math.round(v + (to[j] - v) * k));
    return `rgb(${c[0]},${c[1]},${c[2]})`;
  });
}

function radial(stops) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const x = c.getContext('2d');
  const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  stops.forEach(([o, col]) => gr.addColorStop(o, col));
  x.fillStyle = gr;
  x.fillRect(0, 0, 128, 128);
  return c;
}

function beam() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 256;
  const x = c.getContext('2d');
  const h = x.createLinearGradient(0, 0, 64, 0);
  h.addColorStop(0, 'rgba(255,210,120,0)');
  h.addColorStop(0.5, 'rgba(255,226,160,1)');
  h.addColorStop(1, 'rgba(255,210,120,0)');
  x.fillStyle = h;
  x.fillRect(0, 0, 64, 256);
  x.globalCompositeOperation = 'destination-in';
  const v = x.createLinearGradient(0, 0, 0, 256);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,1)');
  x.fillStyle = v;
  x.fillRect(0, 0, 64, 256);
  return c;
}

function tint(rgb) {
  return radial([[0, `rgba(${rgb},1)`], [0.4, `rgba(${rgb},0.4)`], [1, `rgba(${rgb},0)`]]);
}

export function makeSprites() {
  return {
    soft: radial([[0, 'rgba(255,255,255,1)'], [0.45, 'rgba(255,255,255,0.65)'], [1, 'rgba(255,255,255,0)']]),
    gold: radial([[0, 'rgba(255,205,90,1)'], [0.35, 'rgba(255,165,40,0.45)'], [1, 'rgba(255,140,20,0)']]),
    core: radial([[0, 'rgba(255,251,235,1)'], [0.3, 'rgba(255,226,150,0.75)'], [1, 'rgba(255,200,100,0)']]),
    cold: radial([[0, 'rgba(150,190,255,0.7)'], [1, 'rgba(120,160,255,0)']]),
    beam: beam(),
    blue: tint('90,140,255'),
    white: tint('240,244,255'),
    red: tint('255,60,40'),
  };
}

export const PALETTE = {
  floor: ['#1a1f2e', '#1c2131', '#171b28', '#1f2434'],
  darkFloor: ['#0d1019', '#0b0e16', '#0f121c'],
  stone: '#272d3f',
  wall: ramp([12, 15, 24], [40, 48, 66], 7),
  wallTop: '#4a5571',
  wallTopAlt: '#434d67',
  wallRim: '#7d8bab',
  pillar: ramp([46, 53, 72], [92, 104, 132], 7),
  ghost: ramp([110, 132, 180], [228, 238, 255], 13),
  soul: ramp([64, 70, 84], [148, 156, 172], 13),
  own: ramp([60, 112, 134], [168, 226, 242], 13),
  hand: ramp([5, 6, 10], [104, 110, 128], 11),
  cloth: ramp([40, 48, 66], [80, 92, 118], 4),
  skin: ramp([86, 94, 112], [150, 158, 178], 4),
  orb: ramp([196, 124, 36], [255, 248, 220], 9),
  altar: ramp([30, 35, 48], [64, 72, 94], 3),
  lamp: ramp([214, 160, 80], [255, 250, 228], 7),
  lampOff: ramp([38, 42, 56], [84, 90, 110], 7),
  cuco: ramp([4, 2, 6], [62, 18, 30], 13),
  flames: [ramp([40, 76, 200], [196, 218, 255], 7), ramp([168, 178, 200], [255, 255, 255], 7), ramp([140, 18, 18], [255, 150, 120], 7)],
  plank: '#6b5238',
};
