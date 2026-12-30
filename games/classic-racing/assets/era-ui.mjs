import { SCREEN_W, isTransitioning } from './transition.mjs';
import { CRT, MONACO } from './render/topdown.mjs';
import { RALLY } from './render/maze.mjs';
import { drawNight, drawNightIcon } from './render/night.mjs';
import { drawLcdIcon } from './render/lcd.mjs';
import { drawHandheld } from './render/handheld.mjs';
import { drawTurbo, drawTurboIcon } from './render/turbo.mjs';
import { drawEightBit, drawEightBitIcon } from './render/eight-bit.mjs';
import { drawSixteenBit, drawSixteenBitIcon } from './render/sixteen-bit.mjs';
import { ANTIGRAVITY, SPEED_OVAL, drawThirtyTwoBit, drawThirtyTwoBitIcon } from './render/thirty-two-bit.mjs';
import { SIXTY_FOUR, ONE_TWENTY_EIGHT, TOUGE_NIGHT, STREET_RACE, SUMMIT_CIRCUIT, MODERN_HD } from './render/glide.mjs';

export const ERA_UI = {
  crt: { draw: CRT.draw, icon: CRT.drawIcon, sharp: 1 },
  night: { draw: drawNight, icon: drawNightIcon, sharp: 1 },
  monaco: { draw: MONACO.draw, icon: MONACO.drawIcon, sharp: 1 },
  rally: { draw: RALLY.draw, icon: RALLY.drawIcon, sharp: 1 },
  lcd: { draw: drawHandheld, icon: drawLcdIcon, sharp: 2 },
  turbo: { draw: drawTurbo, icon: drawTurboIcon, sharp: 1 },
  'eight-bit': { draw: drawEightBit, icon: drawEightBitIcon, sharp: 1 },
  'sixteen-bit': { draw: drawSixteenBit, icon: drawSixteenBitIcon, sharp: 1 },
  'thirty-two-bit': { draw: drawThirtyTwoBit, icon: drawThirtyTwoBitIcon, sharp: 1 },
  oval: { draw: SPEED_OVAL.draw, icon: SPEED_OVAL.drawIcon, sharp: 1 },
  antigrav: { draw: ANTIGRAVITY.draw, icon: ANTIGRAVITY.drawIcon, sharp: 1 },
  'sixty-four-bit': { draw: SIXTY_FOUR.draw, icon: SIXTY_FOUR.drawIcon, sharp: 1 },
  'one-twenty-eight-bit': { draw: ONE_TWENTY_EIGHT.draw, icon: ONE_TWENTY_EIGHT.drawIcon, sharp: 2 },
  touge: { draw: TOUGE_NIGHT.draw, icon: TOUGE_NIGHT.drawIcon, sharp: 2 },
  street: { draw: STREET_RACE.draw, icon: STREET_RACE.drawIcon, sharp: 2 },
  summit: { draw: SUMMIT_CIRCUIT.draw, icon: SUMMIT_CIRCUIT.drawIcon, sharp: 2 },
  'modern-hd': { draw: MODERN_HD.draw, icon: MODERN_HD.drawIcon, sharp: 3 },
};

export function sharpness(state, canvas) {
  const eras = isTransitioning(state) ? [state.era, state.nextEra] : [state.era];
  const limit = Math.max(...eras.map((era) => ERA_UI[era].sharp));
  const screen = ((canvas.clientWidth || SCREEN_W) * (window.devicePixelRatio || 1)) / SCREEN_W;
  return limit === 1 ? 1 : Math.min(limit, Math.max(1.5, Math.ceil(screen * 4) / 4));
}
