// Roadside of the 2004 circuit: asphalt, pits, grandstand, braking boards and firs.
import { hash } from './apex-textures.mjs';
import { bake, fade } from './bakery.mjs';
import { pine, roundTree, speckle } from './glide-art.mjs';

export const asphalt = bake(256, 256, (g, w, h) => {
  for (let k = 0; k < 2600; k++) {
    g.fillStyle = k % 2 ? 'rgba(150, 156, 164, 0.3)' : 'rgba(34, 38, 44, 0.34)';
    g.fillRect(hash(k, 1) * w, hash(k, 2) * h, 1.6, 2.4);
  }
  g.fillStyle = 'rgba(30, 33, 38, 0.42)';
  g.fillRect(0, h * 0.5, w, 2);
  g.fillRect(w * 0.5 - 1, 0, 1.5, h);
});

export const pits = bake(420, 150, (g, w, h) => {
  g.fillStyle = fade(g, [0, 0, 0, h], [[0, '#ffffff'], [1, '#d4dbe2']]);
  g.fillRect(0, h * 0.16, w, h * 0.84);
  g.fillStyle = '#d83236';
  g.fillRect(0, h * 0.1, w, h * 0.09);
  g.fillStyle = '#4c6c84';
  g.fillRect(0, h * 0.25, w, h * 0.16);
  for (let k = 0; k < 6; k++) {
    g.fillStyle = '#2c343c';
    g.fillRect(k * (w / 6) + 8, h * 0.52, w / 6 - 16, h * 0.48);
    g.fillStyle = '#f8f6ea';
    g.fillRect(k * (w / 6), h * 0.25, 4, h * 0.16);
  }
});

const CROWD = ['#d83236', '#f8f6ea', '#328bd5', '#f6be24', '#2c343c', '#5c9c54'];
export const stand = bake(420, 170, (g, w, h) => {
  g.fillStyle = '#c4ccd4';
  g.fillRect(0, h * 0.3, w, h * 0.7);
  for (let k = 0; k < 5 * 60; k++) {
    g.fillStyle = CROWD[Math.floor(hash(k, 9) * CROWD.length)];
    g.fillRect((k % 60) * 7 + hash(k, 3) * 3, h * 0.36 + Math.floor(k / 60) * 17, 4.5, 9);
  }
  g.fillStyle = '#f8f6ea';
  g.fillRect(0, h * 0.04, w, h * 0.12);
  g.fillStyle = '#6c7884';
  for (let k = 0; k < 5; k++) g.fillRect(k * (w / 4.05), h * 0.14, 5, h * 0.86);
});

const board = (text) => bake(110, 120, (g, w, h) => {
  g.fillStyle = '#5c6670';
  g.fillRect(w * 0.2, h * 0.5, 7, h * 0.5);
  g.fillRect(w * 0.74, h * 0.5, 7, h * 0.5);
  g.fillStyle = '#f8f6ea';
  g.fillRect(0, 0, w, h * 0.6);
  g.fillStyle = '#d83236';
  g.fillRect(0, h * 0.5, w, h * 0.1);
  g.fillStyle = '#101821';
  g.font = '900 46px "Arial Black", Arial, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, w / 2, h * 0.27, w * 0.88);
});
export const BOARDS = [150, 100, 50].map((metres) => ({ metres, art: board(String(metres)) }));

export const FIR = pine({ size: 300, leaves: ['78, 142, 84', '32, 84, 60', '20, 62, 46'], wood: '#5b4029', tiers: 9 });
export const BROADLEAF = roundTree({ size: 200, leaves: ['40, 84, 44', '64, 118, 52', '104, 152, 66', '150, 184, 84'], wood: '#5b4029', seed: 29 });
export const GRASS = speckle(256, ['150, 194, 92', '96, 148, 62', '166, 204, 104', '110, 160, 68'], 320, 11);
