import { INK, RED, WASHI, GOLD, shape, ball, curve, at } from './art.mjs';

function seigaiha(c, { w, h }, top) {
  c.lineWidth = 2;
  c.strokeStyle = '#EBCFA9';
  for (let row = 0; top + row * 20 < h + 40; row += 1) {
    for (let x = (row % 2) * 32; x < w + 64; x += 64) {
      [30, 20, 10].forEach((r) => {
        c.beginPath();
        c.arc(x, top + 34 + row * 20, r, Math.PI, 0);
        c.stroke();
      });
    }
  }
}

function hills(c, { w }, floor) {
  shape(c, '#F6D9CF', () => {
    c.moveTo(-10, floor);
    c.quadraticCurveTo(w * 0.2, floor - 150, w * 0.42, floor);
    c.moveTo(w * 0.5, floor);
    c.quadraticCurveTo(w * 0.82, floor - 200, w + 40, floor);
  }, 0);
}

function garland(c, { w }) {
  curve(c, '#E3CFA4', 9, () => {
    c.moveTo(-10, 2);
    c.quadraticCurveTo(w / 2, 14, w + 10, 2);
  });
}

function bamboo(c, x, height) {
  shape(c, '#79A65A', () => c.rect(x - 11, -height, 22, height), 3.5);
  ball(c, [x, -height, 11, 6], '#DCE8B4', 3.5);
  curve(c, '#4F7A3C', 3, () => {
    c.moveTo(x - 10, -height * 0.55);
    c.lineTo(x + 10, -height * 0.55);
  });
}

function kadomatsu(c, x, y, s) {
  at(c, { x, y, s }, () => {
    [-1, 1].forEach((side) => at(c, { x: side * 26, y: -50, r: side * 0.7 }, () => {
      shape(c, '#3F7048', () => c.ellipse(0, -14, 12, 32, 0, 0, Math.PI * 2), 3);
    }));
    bamboo(c, -23, 100);
    bamboo(c, 23, 112);
    bamboo(c, 0, 142);
    shape(c, '#D9B36C', () => c.roundRect(-42, -52, 84, 52, 6));
    shape(c, RED, () => c.rect(-42, -34, 84, 12), 3);
    ball(c, [0, -28, 9], GOLD, 3);
  });
}

export function backdrop(c, layout) {
  const { w, h, floor } = layout;
  c.fillStyle = WASHI;
  c.fillRect(0, 0, w, h);
  ball(c, [...layout.sun, layout.sunR], '#F6B9AE', 0);
  hills(c, layout, floor);
  c.fillStyle = '#F8E3C2';
  c.fillRect(0, floor, w, h - floor);
  c.save();
  c.beginPath();
  c.rect(0, floor, w, h - floor);
  c.clip();
  seigaiha(c, layout, floor);
  c.restore();
  curve(c, '#D9B98C', 4, () => {
    c.moveTo(0, floor);
    c.lineTo(w, floor);
  });
  garland(c, layout);
  layout.kadomatsu.forEach((spot) => kadomatsu(c, ...spot));
}

function fan(c, x, y, r) {
  at(c, { x, y, r }, () => {
    shape(c, RED, () => {
      c.moveTo(0, 0);
      c.arc(0, 0, 66, -Math.PI * 0.85, -Math.PI * 0.15);
      c.closePath();
    });
    ball(c, [0, -42, 14], GOLD, 0);
    curve(c, '#8F0B20', 2, () => {
      for (let i = 1; i < 6; i += 1) {
        const angle = -Math.PI * (0.85 - i * 0.117);
        c.moveTo(0, 0);
        c.lineTo(Math.cos(angle) * 64, Math.sin(angle) * 64);
      }
    });
  });
}

export function rays(c, now) {
  const turn = now / 2600;
  c.save();
  c.globalAlpha = 0.42;
  for (let i = 0; i < 16; i += 1) {
    const angle = turn + (i * Math.PI) / 8;
    c.beginPath();
    c.moveTo(0, -60);
    c.arc(0, -60, 900, angle, angle + Math.PI / 16);
    c.fillStyle = i % 2 ? '#F2C230' : '#E4495C';
    c.fill();
  }
  c.restore();
  const wave = Math.sin(now / 140) * 0.12;
  fan(c, -176, -150, -0.35 + wave);
  fan(c, 176, -150, 0.35 - wave);
}
