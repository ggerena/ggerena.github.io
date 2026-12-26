export const INK = '#2B2320';
export const RED = '#C8102E';
export const WASHI = '#FFF8E7';
export const GOLD = '#D4A017';
export const LIGHT = '#FFD84A';
export const FONT = '"Hiragino Maru Gothic ProN", "BIZ UDPGothic", "Yu Gothic UI", Meiryo, "Noto Sans JP", "Malgun Gothic", "Noto Sans KR", "Microsoft YaHei", "Noto Sans SC", system-ui, sans-serif';

const WOOL = '#FFFDF6';
const SKIN = '#FFE0CC';
const PINK = '#F59CA6';

export function shape(c, fill, path, width = 4) {
  c.beginPath();
  path(c);
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (width) {
    c.lineWidth = width;
    c.strokeStyle = INK;
    c.stroke();
  }
}

export function ball(c, [x, y, rx, ry = rx], fill, width = 4) {
  shape(c, fill, () => c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2), width);
}

export function curve(c, color, width, path) {
  c.beginPath();
  path(c);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}

export function at(c, { x = 0, y = 0, s = 1, sx = s, sy = s, r = 0 }, paint) {
  c.save();
  c.translate(x, y);
  c.rotate(r);
  c.scale(sx, sy);
  paint();
  c.restore();
}

export function label(c, text, { x, y, size, color = INK, align = 'left', outline = 0, max }) {
  c.font = `800 ${size}px ${FONT}`;
  c.textAlign = align;
  c.textBaseline = 'middle';
  if (outline) {
    c.lineWidth = outline;
    c.strokeStyle = INK;
    c.strokeText(text, x, y, max);
  }
  c.fillStyle = color;
  c.fillText(text, x, y, max);
}

export function bigLabel(c, text, { x, y, size, width, color = '#FFFFFF', pop = 1 }) {
  c.font = `800 ${size}px ${FONT}`;
  const fit = Math.min(1, width / c.measureText(text).width);
  at(c, { x, y, s: fit * pop }, () => {
    label(c, text, { x: 0, y: 0, size, color, align: 'center', outline: size * 0.24 });
  });
}

export function pillLabel(c, text, { x, y, size, width }) {
  c.font = `800 ${size}px ${FONT}`;
  const wide = c.measureText(text).width;
  at(c, { x, y, s: Math.min(1, (width - 28) / wide) }, () => {
    shape(c, INK, () => c.roundRect(-wide / 2 - 14, -size * 0.75, wide + 28, size * 1.5, size * 0.75), 0);
    label(c, text, { x: 0, y: 1, size, color: '#FFE89E', align: 'center' });
  });
}

export function starPath(c, radius) {
  for (let i = 0; i < 10; i += 1) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 ? radius * 0.48 : radius;
    c.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
  }
  c.closePath();
}

const SHORN = [1, 6, 4, 9, 2, 7];

function wool(c, lost) {
  const puffs = [];
  const bald = SHORN.slice(0, lost * 2);
  if (lost) ball(c, [0, 0, 49, 45], SKIN);
  for (let i = 0; i < 10; i += 1) {
    if (bald.includes(i)) continue;
    const angle = (i / 10) * Math.PI * 2;
    puffs.push([Math.cos(angle) * 42, Math.sin(angle) * 38, 19]);
  }
  puffs.forEach((puff) => ball(c, puff, WOOL, 7));
  puffs.forEach((puff) => ball(c, puff, WOOL, 0));
  ball(c, [0, 0, 46, 42], WOOL, 0);
}

function eyeArc(c, x, up) {
  curve(c, INK, 4, () => {
    c.moveTo(x - 6, 2 + up);
    c.quadraticCurveTo(x, 2 - up * 2, x + 6, 2 + up);
  });
}

const EYES = {
  happy(c, x) {
    ball(c, [x, 1, 4.5, 6], INK, 0);
    ball(c, [x + 1.5, -1.5, 1.8], '#FFFFFF', 0);
  },
  joy(c, x) {
    eyeArc(c, x, 3);
  },
  oops(c, x) {
    const side = Math.sign(x);
    curve(c, INK, 4, () => {
      c.moveTo(x + side * 5, -4);
      c.lineTo(x - side * 4, 1);
      c.lineTo(x + side * 5, 6);
    });
  },
};

const MOUTHS = {
  happy(c) {
    curve(c, INK, 3, () => {
      c.arc(-4, 11, 4, 0, Math.PI);
      c.moveTo(8, 11);
      c.arc(4, 11, 4, 0, Math.PI);
    });
  },
  joy(c) {
    shape(c, '#B3263B', () => {
      c.arc(0, 10, 7, 0, Math.PI);
      c.closePath();
    }, 3);
  },
  oops(c) {
    ball(c, [0, 14, 4, 5], '#B3263B', 3);
  },
};

function face(c, mood) {
  [-1, 1].forEach((side) => {
    at(c, { x: side * 34, y: 2, r: side * 0.5 }, () => ball(c, [0, 0, 13, 7], SKIN));
  });
  ball(c, [0, 6, 31, 27], SKIN);
  [-14, 14].forEach((x) => EYES[mood](c, x));
  [-21, 21].forEach((x) => ball(c, [x, 12, 6, 4], PINK, 0));
  MOUTHS[mood](c);
}

export function bow(c, color) {
  [-1, 1].forEach((side) => {
    shape(c, color, () => {
      c.moveTo(0, 0);
      c.quadraticCurveTo(side * 12, -18, side * 25, -11);
      c.quadraticCurveTo(side * 28, 4, side * 22, 11);
      c.quadraticCurveTo(side * 12, 12, 0, 0);
    }, 3.5);
  });
  ball(c, [0, 0, 6], color, 3.5);
}

function redHorns(c) {
  [-1, 1].forEach((side) => shape(c, '#E5263C', () => {
    c.moveTo(side * 9, -34);
    c.quadraticCurveTo(side * 14, -58, side * 32, -66);
    c.quadraticCurveTo(side * 38, -46, side * 30, -28);
    c.closePath();
  }));
}

export function sheep(c, { x, y, s = 1, mood = 'happy', ribbon = RED, bob = 0, r = 0, lost = 0, horns = false }) {
  at(c, { x, y: y + bob, s, r }, () => {
    wool(c, lost);
    if (horns) redHorns(c);
    face(c, mood);
    [-14, 0, 14].forEach((puff) => ball(c, [puff, -20 - (puff ? 0 : 4), 11], WOOL, 0));
    if (!horns) at(c, { x: 20, y: -36, r: 0.2 }, () => bow(c, ribbon));
  });
}

export function arm(c, from, to) {
  [[INK, 24], [WOOL, 17]].forEach(([color, width]) => {
    curve(c, color, width, () => {
      c.moveTo(...from);
      c.quadraticCurveTo((from[0] + to[0]) / 2, Math.min(from[1], to[1]) - 8, ...to);
    });
  });
  ball(c, [to[0], to[1], 14, 12], SKIN);
  ball(c, [to[0], to[1] + 2, 5, 4], PINK, 0);
}

export function mortar(c) {
  shape(c, '#B9793F', () => {
    c.moveTo(-98, 0);
    c.bezierCurveTo(-96, 70, -52, 62, -60, 92);
    c.quadraticCurveTo(-78, 104, -80, 130);
    c.lineTo(80, 130);
    c.quadraticCurveTo(78, 104, 60, 92);
    c.bezierCurveTo(52, 62, 96, 70, 98, 0);
    c.closePath();
  }, 5);
  curve(c, '#99602E', 4, () => {
    c.moveTo(-70, 34);
    c.quadraticCurveTo(-62, 52, -46, 64);
    c.moveTo(66, 30);
    c.quadraticCurveTo(60, 50, 44, 62);
    c.moveTo(-50, 116);
    c.lineTo(-14, 116);
  });
  shape(c, RED, () => {
    c.moveTo(-57, 80);
    c.quadraticCurveTo(0, 92, 57, 80);
    c.lineTo(60, 95);
    c.quadraticCurveTo(0, 107, -60, 95);
    c.closePath();
  });
  at(c, { y: 92 }, () => bow(c, GOLD));
  ball(c, [0, 0, 98, 25], '#D79A5B', 5);
  ball(c, [0, 2, 80, 17], '#8A5528', 3);
}

export function mochi(c, [sx, sy], golden) {
  at(c, { y: 12, sx, sy }, () => {
    shape(c, golden ? '#FFF0B8' : '#FFFFFF', () => {
      c.moveTo(-64, -8);
      c.bezierCurveTo(-66, -44, -30, -48, 0, -48);
      c.bezierCurveTo(30, -48, 66, -44, 64, -8);
      c.quadraticCurveTo(0, 14, -64, -8);
    });
    curve(c, '#F1DFC8', 5, () => {
      c.moveTo(-48, -10);
      c.quadraticCurveTo(0, 5, 48, -10);
    });
    [-14, 14].forEach((x) => ball(c, [x, -22, 2.6, 3.4], INK, 0));
    [-24, 24].forEach((x) => ball(c, [x, -15, 5, 3], PINK, 0));
  });
}

export function mallet(c, depth) {
  const angle = 0.95 * (1 - depth) - 0.02;
  at(c, { x: 186, y: -52, r: angle }, () => {
    shape(c, '#D79A5B', () => c.roundRect(-190, -7, 200, 14, 7));
    shape(c, '#E8B679', () => c.roundRect(-214, -40, 48, 72, 10), 5);
    shape(c, RED, () => c.rect(-214, 8, 48, 9), 3);
  });
}

function oniBody(c) {
  ball(c, [0, 0, 47, 44], '#6FA8C9');
  shape(c, '#F2C230', () => {
    c.moveTo(-44, 16);
    c.quadraticCurveTo(0, 30, 44, 16);
    c.quadraticCurveTo(30, 46, 0, 44);
    c.quadraticCurveTo(-30, 46, -44, 16);
  });
  [-22, 0, 22].forEach((x) => curve(c, INK, 4, () => {
    c.moveTo(x - 4, 28);
    c.lineTo(x + 4, 38);
  }));
}

function oniHead(c) {
  [-1, 1].forEach((side) => {
    shape(c, GOLD, () => {
      c.moveTo(side * 12, -38);
      c.quadraticCurveTo(side * 18, -58, side * 27, -62);
      c.quadraticCurveTo(side * 34, -44, side * 30, -30);
      c.closePath();
    });
  });
  [[-18, -36], [0, -42], [18, -36]].forEach(([x, y]) => ball(c, [x, y, 13], '#59413A'));
}

function oniFace(c, laughing) {
  [-15, 15].forEach((x) => EYES[laughing ? 'joy' : 'happy'](c, x));
  [-26, 26].forEach((x) => ball(c, [x, 9, 6, 4], PINK, 0));
  shape(c, '#8E2036', () => {
    c.arc(0, 7, laughing ? 12 : 8, 0, Math.PI);
    c.closePath();
  }, 3);
  shape(c, '#FFFFFF', () => {
    c.moveTo(-7, 7);
    c.lineTo(-4, 13);
    c.lineTo(-1, 7);
  }, 0);
}

export function oniBust(c, { laughing = false, puff = 0 }) {
  oniBody(c);
  oniHead(c);
  oniFace(c, laughing);
  if (!puff) return;
  [-1, 1].forEach((side) => ball(c, [side * 22, 8, 8 + puff * 10], '#F59CA6', 3));
  ball(c, [0, 12, 7], '#8E2036', 3);
}

export function mikan(c) {
  ball(c, [0, 0, 21, 19], '#F08A24');
  ball(c, [-7, -6, 5, 3], '#FFC078', 0);
  [-1, 1].forEach((side) => at(c, { x: side * 11, y: -20, r: side * 0.5 }, () => {
    ball(c, [0, 0, 12, 5], '#4E8B4A', 3);
  }));
}

export function kagami(c, { fruit = true, sway = 0 } = {}) {
  shape(c, '#E8B679', () => c.roundRect(-92, 0, 184, 18, 4));
  shape(c, '#D79A5B', () => {
    c.moveTo(-62, 18);
    c.lineTo(62, 18);
    c.lineTo(72, 74);
    c.lineTo(-72, 74);
    c.closePath();
  });
  ball(c, [0, 46, 14], WASHI);
  [-1, 1].forEach((side) => shape(c, RED, () => {
    c.moveTo(side * 30, 0);
    c.lineTo(side * 74, 0);
    c.lineTo(side * 70, 34);
    c.lineTo(side * 52, 22);
    c.closePath();
  }, 3));
  at(c, { x: sway * 0.3 }, () => {
    ball(c, [0, -26, 72, 30], '#FFFFFF');
    [-12, 12].forEach((x) => ball(c, [x, -26, 3, 4], INK, 0));
    [-24, 24].forEach((x) => ball(c, [x, -18, 7, 4], PINK, 0));
    curve(c, INK, 3, () => c.arc(0, -21, 5, 0, Math.PI));
  });
  ball(c, [sway, -66, 50, 24], '#FFFFFF');
  if (fruit) at(c, { x: sway, y: -102 }, () => mikan(c));
}
