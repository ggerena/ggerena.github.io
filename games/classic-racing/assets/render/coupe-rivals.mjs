import { bars, garageCar, rounds, twin } from './coupes.mjs';
import { COMPACT, HATCHBACK, SEDAN, SPIDER, SPORT, TOURER, TUNER, WAGON } from './coupe-shapes.mjs';

const rival = (shape, color, tail, low = color, blade = color) => garageCar({ shape, color, low, blade, edge: blade, tail }, [false]);
const wide = (y) => bars(y, 0.58, 0.22, 0.05);
const lowWing = { y: 1, half: 0.82, from: -0.08, to: 0.2, strut: 0.55 };
const highWing = { y: 1.24, half: 0.9, from: -0.12, to: 0.2, strut: 0.55, plate: 0.06 };
const roofWing = { y: 1.42, half: 0.62, from: 0.1, to: 0.48 };
const single = [{ x: -0.5, y: 0.42 }];

export const RIVALS = {
  meadow: [
    rival(COMPACT, '#ffd800', { lamps: bars(0.76, 0.68, 0.09, 0.13), pipes: single, number: '9', wing: { ...roofWing, y: 1.5 } }, '#2a2c36'),
    rival(SPORT, '#28a040', { panel: [0.6, 0.82], lamps: wide(0.71), pipes: single, number: '7', wing: lowWing }, '#f0f0ea', '#e02020'),
    rival(HATCHBACK, '#2450d8', { lamps: rounds(0.72, 0.62, 0.4, [0.09]), pipes: single, number: '8' }, '#f4f4fa'),
    rival(SEDAN, '#f2f2f6', { panel: [0.66, 0.88], lamps: wide(0.77), pipes: single, number: '2', wing: { ...lowWing, y: 1.12 } }, '#2048d0', '#2048d0'),
  ],
  rain: [
    rival(SEDAN, '#e4e8ee', { lamps: bars(0.8, 0.62, 0.17, 0.07), pipes: single }, '#aab2bd'),
    rival(COMPACT, '#2c74e0', { lamps: bars(0.86, 0.7, 0.07, 0.13), pipes: single }),
    rival(WAGON, '#eaa420', { lamps: bars(0.88, 0.76, 0.055, 0.2), pipes: single }, '#5c4420'),
    rival(SPORT, '#a8b0ba', { panel: [0.6, 0.8], lamps: wide(0.7), pipes: twin(0.52, 0.42) }),
  ],
  touge: [
    rival(HATCHBACK, '#ece9dc', { panel: [0.6, 0.8], lamps: bars(0.7, 0.52, 0.2, 0.05), pipes: single }, '#16171d'),
    rival(COMPACT, '#2c62c8', { lamps: bars(0.78, 0.68, 0.08, 0.11), pipes: single, wing: { ...roofWing, y: 1.5 } }),
    rival(SPIDER, '#c4703a', { panel: [0.5, 0.7], lamps: rounds(0.6, 0.7, 0.46, [0.08]), pipes: twin(0.46, 0.4) }),
    rival(TOURER, '#7844b4', { panel: [0.58, 0.82], lamps: wide(0.7), pipes: twin(0.52, 0.42), wing: lowWing }),
  ],
  street: [
    rival(COMPACT, '#18a8d8', { lamps: rounds(0.76, 0.66, 0.45, [0.09]), pipes: [{ x: 0.48, y: 0.43, r: 0.09 }], wing: { ...roofWing, y: 1.5 } }, '#10141c', '#10141c'),
    rival(SPORT, '#7c3cd8', { panel: [0.58, 0.82], lamps: wide(0.7), pipes: twin(0.52, 0.42, 0.075), wing: lowWing }, '#f0f0f8', '#f0f0f8'),
    rival(TUNER, '#f0a010', { panel: [0.54, 0.8], lamps: rounds(0.67, 0.72, 0.48, [0.1]), pipes: twin(0.4, 0.4, 0.075), wing: highWing }, '#10141c', '#10141c'),
    rival(HATCHBACK, '#48c848', { panel: [0.6, 0.8], lamps: bars(0.7, 0.54, 0.18, 0.05), pipes: single }, '#10141c'),
  ],
  summit: [
    rival(TOURER, '#f4f6f8', { panel: [0.58, 0.82], lamps: wide(0.7), pipes: twin(0.6, 0.42), wing: { ...highWing, y: 1.12 } }, '#d83236', '#d83236'),
    rival(TUNER, '#1c58c0', { panel: [0.54, 0.8], lamps: rounds(0.67, 0.72, 0.47, [0.1]), pipes: twin(0.52, 0.4), wing: highWing }, '#f4f6f8', '#f4f6f8'),
    rival(SPORT, '#f6be24', { lamps: bars(0.74, 0.7, 0.11, 0.09), pipes: twin(0.5, 0.42), wing: highWing }, '#20242c', '#20242c'),
    rival(SPIDER, '#2c7850', { panel: [0.5, 0.7], lamps: wide(0.6), pipes: twin(0.46, 0.4), wing: lowWing }, '#f0e8c8', '#f0e8c8'),
  ],
};
