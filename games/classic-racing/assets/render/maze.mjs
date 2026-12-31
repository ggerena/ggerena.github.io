// Scene of 1980: the map keeps its bearing and scrolls under the car, which turns to face its street.
import { SCREEN_W as W, SCREEN_H as H } from '../transition.mjs';
import { COLS, EDGE_TILES, HEADINGS, ROCKS, ROWS, activeChasers, bookedTurn, createMaze, isOpen, nextTurns, tileOf } from '../rally-maze.mjs';
import { px } from './eight-bit-world.mjs';
import { HALF, PLAYER_Y, createTopdown, drawCar } from './topdown.mjs';

const TILE = 36;
const EDGE = TILE * EDGE_TILES;
const STREET = 46;
const KERB = 3;
const CAR_SCALE = 0.66;
const HERO_Y = H / 2;
const PARKED = createMaze();
const RED_CARS = [['#ff3030', '#ffd0d0'], ['#e01848', '#ffe14d'], ['#ff5a1e', '#ffffff']].map(([body, trim]) => ({ body, trim, tyre: '#080c28', glass: '#400c18' }));
const BLOCKS = [['#d84c20', '#ff8c50'], ['#18a058', '#50d88c'], ['#8c4a1c', '#c07838']];
const RADAR = { X: W - 100, Y: H - 100, SIZE: 92, CELL: 10 };

const mazeOf = ({ sim }) => sim.maze || PARKED;
const headingOf = (maze, { reducedMotion }) => ((maze.dir - (reducedMotion ? 0 : maze.swing)) * Math.PI) / 2;
const centre = (maze) => tileOf(maze).map((v) => v * TILE);

function heroAt(state) {
  const { settle } = mazeOf(state);
  return {
    x: W / 2 + state.sim.playerX * HALF, y: PLAYER_Y + (HERO_Y - PLAYER_Y) * settle, scale: 1 + (CAR_SCALE - 1) * settle,
    angle: headingOf(mazeOf(state), state),
  };
}

function upright(ctx, x, y, angle, draw) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  draw();
  ctx.restore();
}

function eachStreet(draw) {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (isOpen({ c, r }, 1)) draw(c * EDGE, r * EDGE, EDGE, 0);
      if (isOpen({ c, r }, 2)) draw(c * EDGE, r * EDGE, 0, EDGE);
    }
  }
}

function drawBlocks(ctx) {
  const size = EDGE - STREET - 14;
  for (let r = -3; r < ROWS + 2; r++) {
    for (let c = -3; c < COLS + 2; c++) {
      const [body, light] = BLOCKS[(c * 2 + r + 12) % 3];
      const x = (c + 0.5) * EDGE - size / 2;
      const y = (r + 0.5) * EDGE - size / 2;
      px(ctx, x - 3, y - 3, size + 6, size + 6, '#a86c10');
      px(ctx, x, y, size, size, body);
      px(ctx, x + 8, y + 8, size - 16, size - 16, light);
      px(ctx, x + 14, y + 14, size - 28, size - 28, body);
    }
  }
}

function drawStreets(ctx) {
  for (const [half, color] of [[STREET / 2 + KERB, '#ffffff'], [STREET / 2, '#1c2c8c']]) {
    eachStreet((x, y, w, h) => px(ctx, x - half, y - half, w + half * 2, h + half * 2, color));
  }
  eachStreet((x, y, w, h) => {
    for (const at of [0.36, 0.5, 0.64]) px(ctx, x + w * at - 2, y + h * at - 2, 4, 4, '#5c74f0');
  });
}

function drawRock(ctx) {
  px(ctx, -15, -9, 30, 21, '#3c2c24');
  px(ctx, -11, -14, 21, 24, '#8c7464');
  px(ctx, -7, -11, 10, 7, '#d0b8a0');
  px(ctx, 3, 1, 9, 7, '#64503f');
}

function drawFlag(ctx) {
  px(ctx, -9, -15, 3, 31, '#ffffff');
  px(ctx, -6, -15, 19, 15, '#ffe100');
  px(ctx, -1, -11, 8, 7, '#f07800');
}

function drawArrow(ctx, side) {
  for (let i = 0; i < 5; i++) px(ctx, side * (10 - i * 4) - 2, -(i * 3 + 2), 5, i * 6 + 4, '#9cb0ff');
}

// Long arrow over the street booked, pointing up before it is rotated: dark edge first, then the bright body.
function drawBooked(ctx, { c, r, dir }) {
  upright(ctx, c * EDGE, r * EDGE, (dir * Math.PI) / 2, () => {
    for (const [edge, color] of [[3, '#080c28'], [0, '#ffe14d']]) {
      px(ctx, -5 - edge, -52 - edge, 10 + edge * 2, 40 + edge * 2, color);
      for (let i = 0; i < 6; i++) px(ctx, -3 - i * 3 - edge, -72 + i * 4 - edge, 6 + i * 6 + edge * 2, 4 + edge * 2, color);
    }
  });
}

function drawHints(ctx, maze) {
  const { c, r, sides } = nextTurns(maze);
  upright(ctx, c * EDGE, r * EDGE, (maze.dir * Math.PI) / 2, () => {
    for (const side of sides) if (side !== maze.want) upright(ctx, side * EDGE * 0.32, 0, 0, () => drawArrow(ctx, side));
  });
  const booked = bookedTurn(maze);
  if (booked) drawBooked(ctx, booked);
}

function drawWorld(ctx, state, maze) {
  drawBlocks(ctx);
  drawStreets(ctx);
  for (const [c, r, dir] of ROCKS) {
    const [dx, dy] = HEADINGS[dir];
    upright(ctx, (c + dx / 2) * EDGE, (r + dy / 2) * EDGE, 0, () => drawRock(ctx));
  }
  if (state.phase === 'play' && maze.flags?.length) drawHints(ctx, maze);
  for (const { c, r } of maze.flags || []) upright(ctx, c * EDGE, r * EDGE, 0, () => drawFlag(ctx));
  if (!maze.flags) return;
  activeChasers(maze).forEach((car, i) => {
    const [x, y] = centre(car);
    upright(ctx, x, y, (car.dir * Math.PI) / 2, () => {
      ctx.scale(CAR_SCALE, CAR_SCALE);
      drawCar(ctx, 0, 0, RED_CARS[i]);
    });
  });
}

function drawScene(ctx, state) {
  const maze = mazeOf(state);
  const { x, y } = heroAt(state);
  const [mx, my] = centre(maze);
  px(ctx, 0, 0, W, H, '#f0b428');
  ctx.save();
  ctx.translate(x, y);
  ctx.translate(-mx, -my);
  drawWorld(ctx, state, maze);
  ctx.restore();
}

function drawRadar(ctx, state) {
  const { maze } = state.sim;
  if (!maze?.flags) return;
  const { X, Y, SIZE, CELL } = RADAR;
  px(ctx, X - 2, Y - 2, SIZE + 4, SIZE + 4, '#ffffff');
  px(ctx, X, Y, SIZE, SIZE, '#080c28');
  ctx.save();
  ctx.beginPath();
  ctx.rect(X, Y, SIZE, SIZE);
  ctx.clip();
  upright(ctx, X + SIZE / 2, Y + SIZE / 2, 0, () => {
    ctx.translate((-(COLS - 1) * CELL) / 2, (-(ROWS - 1) * CELL) / 2);
    const dot = (at, size, color) => {
      const [x, y] = tileOf(at).map((v) => (v / EDGE_TILES) * CELL);
      px(ctx, x - size / 2, y - size / 2, size, size, color);
    };
    px(ctx, -CELL / 2, -CELL / 2, COLS * CELL, ROWS * CELL, '#1c2c8c');
    for (const flag of maze.flags) dot({ ...flag, dir: 0, t: 0 }, 5, '#ffe100');
    for (const car of activeChasers(maze)) dot(car, 5, '#ff4040');
    dot(maze, 7, '#080c28');
    dot(maze, 5, state.blinkPhase && !state.reducedMotion ? '#30b8ff' : '#ffffff');
  });
  ctx.restore();
}

export const RALLY = createTopdown({
  ground: '#f0b428', road: '#1c2c8c',
  player: { body: '#30b8ff', trim: '#ffffff', tyre: '#080c28', glass: '#ffe14d' },
  burst: ['#ffffff', '#ffe14d'],
  hud: { strip: '#080c28', label: '#ffe14d', ink: '#ffffff', life: '#ff4060', spent: '#2c3470' },
  scene: drawScene, overlay: drawRadar, heroAt, face: (ctx, angle) => ctx.rotate(angle),
});
