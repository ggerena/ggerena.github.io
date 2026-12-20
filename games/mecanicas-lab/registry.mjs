import { createOrbita } from './m1-orbita.mjs';
import { createSurf } from './m2-surf.mjs';
import { createSombra } from './m3-sombra.mjs';
import { createEco } from './m4-eco.mjs';
import { createCostura } from './m5-costura.mjs';
import { createGelatina } from './m6-gelatina.mjs';
import { createSoplo, createTono } from './s-voz.mjs';
import { createBandeja, createSacudir } from './s-movimiento.mjs';
import { createFaro, createNorte } from './s-brujula.mjs';
import { createLatido, createPortal } from './s-haptica.mjs';
import { createLuz, createAire } from './s-camara.mjs';
import { createZonaPad, createArenaPad } from './s-gamepad.mjs';

export const CATEGORIES = [
  {
    label: '👆 Táctil',
    sensor: null,
    items: [['Órbita', createOrbita], ['Surf', createSurf], ['Sombra', createSombra], ['Eco', createEco], ['Costura', createCostura], ['Gelatina', createGelatina]],
  },
  { label: '🎙️ Voz', sensor: 'mic', items: [['Soplo y Llama', createSoplo], ['Tono Volador', createTono]] },
  { label: '📐 Movimiento', sensor: 'motion', items: [['Bandeja 2.5D', createBandeja], ['Subir y Sacudir', createSacudir]] },
  { label: '🧭 Brújula', sensor: 'compass', items: [['Faro 360°', createFaro], ['Norte Magnético', createNorte]] },
  { label: '📳 Háptica', sensor: 'haptic', items: [['Latido', createLatido], ['Portal', createPortal]] },
  { label: '📷 Luz/Cám', sensor: 'camera', items: [['Luz y Sombra', createLuz], ['Aire sin Tocar', createAire]] },
  { label: '🎮 8BitDo', sensor: null, items: [['Zona de prueba', createZonaPad], ['Mini-arena', createArenaPad]] },
];
