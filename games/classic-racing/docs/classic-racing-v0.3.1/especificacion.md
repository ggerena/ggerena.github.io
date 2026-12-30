# Classic Racing v0.3.1: especificación para implementar

Repo de destino: `C:\Users\gery_\Code\mine\classic-racing` (no es un repositorio git: respaldar la carpeta antes de tocarla).

Todo lo que sigue ya está escrito y probado en `prototipo/`. **Camino corto:** aplicar `v0.3.1.patch`, comprobar y escuchar. Este documento sirve para revisar el cambio o ajustarlo.

```bash
cd /c/Users/gery_/Code/mine/classic-racing
git apply --whitespace=nowarn /c/Users/gery_/Code/mine/classic-racing/docs/classic-racing-v0.3.1/v0.3.1.patch
node scripts/verify.mjs && km score . --format short
```

Si el parche no calza, el repo cambió después del 23-12-2026 17:23: integrar a mano por archivo, sin copiar la carpeta encima.

## 1. Archivos

| Archivo | Cambio |
| --- | --- |
| `assets/fm-band.mjs` | Nuevo. Banda FM: `createFmBand(AC)` entrega `play(step, t0)` y `stop(instant)` |
| `assets/render/coast-sky.mjs` | Nuevo. Cielo, nubes y línea de árboles |
| `assets/render/coast-hud.mjs` | Nuevo. Marcadores 16 bits |
| `assets/render/pixel-runs.mjs` | Nuevo. Genera sprites al cargar y los dibuja por tramos |
| `assets/music.mjs` | `COAST_TUNE` y `FM_VOICES` nuevos; `BIT_TUNE` intacto |
| `assets/audio.mjs` | Usa la banda; se van `musicBus`, `coastDrums` y `kickDrum` |
| `assets/render/coast-view.mjs` | Solo `HORIZON` 160 → 200 |
| `assets/render/coast-world.mjs`, `coast-props.mjs` | Playa, autopista, palmeras y carteles |
| `assets/render/sixteen-bit.mjs`, `eight-bit.mjs` | Conectan los marcadores nuevos; 8 bits se ve igual |
| `sw.js`, `index.html`, `main.mjs`, `feedback.mjs`, `README.md`, `AGENTS.md`, `scripts/verify.mjs` | Versión, caché v8, archivos nuevos y pruebas |

No se tocan `engine`, `eras`, `road-sim`, `track`, `transition` ni `coast-cars`.

## 2. Música

Composición original en Re mayor, 130 pulsos por minuto (`step` 0,115 s), 16 compases (29,4 s). Parte directo en la melodía. Compases 1–8: tema. Compases 9–16: respuesta más aguda. Redoble de congas en los compases 8 y 16, y platillo en el 1 y el 9.

Acordes: `Gmaj9 F#m7 Em9 A13 | Gmaj9 F#7b9 Bm9 D9 | Em9 A13 F#m7 B7b9 | Gmaj9 C9 F#m7 A13`.

| Capa | Receta | Lugar |
| --- | --- | --- |
| Melodía | Dos voces FM: razón 1 (índice 3,4 → 1,7) y razón 3, desafinada 9 centésimas. Vibrato de 5,6 Hz en notas de más de 0,4 s. Eco de 3 semicorcheas, 24 % | Centro |
| Piano eléctrico | Cuerpo razón 1 y campanilla razón 14 de 0,14 s; 4 notas en los pasos 0, 6 y 11 | Repartido a ambos lados |
| Bajo | Grave razón 1 (índice 4,2) y octava razón 2 (índice 5). El paso 14 sube medio tono al acorde siguiente | Centro |
| Batería | Ruido a 16 kHz con pocos niveles, para dar grano de muestra antigua: bombo, caja con golpes suaves, platillo, shaker y congas | Shaker y congas graves/agudas a los lados |

Volumen medido en Chrome (RMS, dB):

| Mezcla | Melodía | Bajo | Batería | Piano | Motor 16 bits | Música de 8 bits |
| --- | --- | --- | --- | --- | --- | --- |
| -26,9 | -29,6 | -34,5 | -34,4 | -37,7 | -40,2 | -37,6 |

La melodía queda unos 10 dB sobre el motor y la mezcla unos 10 dB sobre la música de 8 bits. Peak de la mezcla: -7,9 dB, sin saturar.

Perillas de ajuste: volumen general `LEVEL` (0,34) en `fm-band.mjs`; cada capa en `FM_VOICES[...].vol`; motor en `level: 0.016` de `engineVoice`.

Reglas de limpieza que no se pueden perder:

- Cada fuente se registra en `live` y desconecta sus nodos al terminar.
- `stop()` (pausa, silencio, cambio de era, fin) baja en 50 ms y desconecta la mesa completa, eco incluido.
- `stop(true)` (pestaña oculta) desconecta al instante: el contexto se suspende y, si no, quedaría un resto de sonido al volver.
- `sfx.start`, `gameover` y `win` llaman `setTrack(null)`, no `track = null`.

## 3. Imagen

Colores tomados de la captura.

| Elemento | Valor |
| --- | --- |
| Horizonte | y = 200 de 320 (62,5 %) |
| Cielo | `#0092fb`, apenas más claro junto al horizonte |
| Nubes | Panorama de 960 px, celda de 3 px, hasta unos 130 px de alto. `#fbfbfb`, sombras `#e8f0f9` y `#cddff2` |
| Horizonte lejano | Árboles `#00a200` / `#006110` sobre franja `#8271d3` y `#00b2d3` |
| Mar | `#0092d3` → `#92ecdc`; espuma `#fbfbfb` y `#d3f3e3` que avanza y retrocede |
| Arena | `#ebdbcb` / `#e3d3c3`; reemplaza todo el pasto |
| Autopista | `#9a9a9a` / `#929292`, 3 líneas discontinuas en -0,5, 0 y 0,5; sin amarillo ni borde rojo |
| Cartel | Flecha `#f30000` de 12 × 9 celdas, cada 56 m si la curva 45 m más adelante supera 0,3; apunta hacia donde dobla |
| Palmeras | 8 hojas y tronco curvo, 2 variantes, 3 tamaños según distancia; solo a la derecha |

La autopista se ve más ancha porque el horizonte bajó. **No cambiar `HALF` (272) ni `HALF_PX`:** ahí se rompen choques, carriles y el cruce desde 8 bits.

### Marcadores

Texto de 15 px con borde oscuro, `textBaseline = 'middle'` (con `top` se corta el japonés).

| Zona | Contenido |
| --- | --- |
| Arriba | Caja magenta `T.score`, caja verde `T.progress` con `n/48`, 3 corazones, monedas |
| Abajo izquierda | Velocidad roja de siete segmentos (celeste con turbo), `km/h` y 16 barras de RPM con cambios simulados |
| Abajo derecha | `T.era16` en amarillo |

El récord (`TOP`) sale de la pantalla solo en 16 bits. Sigue guardándose y se anuncia al final.

## 4. Aceptación

| Comprobación | Exigido | Prototipo |
| --- | --- | --- |
| `node scripts/verify.mjs` | `VERIFY OK` | 827 comprobaciones |
| Bot en las 3 eras | 30/30 | 30/30, también evitando franjas |
| Duración 16 bits | 28–55 s | 31,0–47,7 s |
| Rectángulos por cuadro | < 3.000 | 2.248 (antes 2.717) |
| Nodos de audio a la vez | < 200 | 111 |
| Nodos tras pausa, silencio y pestaña oculta | Solo el motor | Cumple |
| `km score` | ≥ 70,2 | 70,6 |

Restricciones de `verify.mjs`:

- Ningún `.mjs` ni `index.html` puede contener nombres de terceros (juego original, fabricante o marca del auto).
- Conservar `#48b0e8` y `#c8f4ff` en el mar, `#30f0ff` y `#1838a0` en las franjas y `#e01828` solo en el auto del jugador.
- Todo módulo nuevo va en `FILES` de `sw.js` y en la lista de `verify.mjs`.

## 5. Falta comprobar

- **Escuchar la música.** Está medida, no escuchada: melodía y timbres necesitan el oído de Gery (`musica-16bit.wav`).
- Fluidez y sonido en un celular real.
- Una partida completa jugada a mano, sobre todo ver los autos rivales con el horizonte más bajo.
