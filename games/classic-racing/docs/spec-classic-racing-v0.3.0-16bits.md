# Spec Classic Racing `v0.3.0` · Era 16 bits (costa)

Para: Sonnet 5.6. Repo a modificar: `C:\Users\gery_\Code\mine\classic-racing` (no es repositorio Git: copiar la carpeta a un respaldo antes de empezar).
Referencia probada: [`classic-racing-v0.3.0-ref/`](classic-racing-v0.3.0-ref/). Diseño: 23-12-2026.

![Costa](classic-racing-v0.3.0-ref/costa.png)
![Transición](classic-racing-v0.3.0-ref/transicion.png)

## 1. Qué está probado y qué falta

| Pieza | Estado |
|---|---|
| Simulación por era, colinas, franjas, 2 arcos, meta 48 | Código en la referencia, simulado en Node |
| Costa, convertible, tráfico, palmeras, arco | Código en la referencia, imágenes generadas con ese código |
| HUD de la era, humo, monedas y choque en 16 bits, `main.mjs`, CSS, i18n, audio, `sw.js`, `verify.mjs` | **Por hacer** (secciones 5 a 9) |
| Sonido, fluidez en celular y diversión | `NO PROBADO` |

Mediciones de la referencia (60 semillas salvo que se indique; bot de `balance.mjs`):

| Medida | Resultado |
|---|---|
| Victorias LCD → 8 → 16 bits | 60/60 |
| Victorias evitando franjas (30 semillas) | 30/30 |
| Victorias persiguiendo franjas a toda costa | 60/60 |
| Era 16 bits, mín/mediana/máx (30 semillas) | 31 / 37 / 48 s |
| Partida completa, mín/mediana/máx (30 semillas) | 90 / 100 / 113 s |
| Bot que decide solo cada 0,25 s | 33/60 (la dificultad existe) |
| Sin tocar nada desde que empieza 16 bits | 0/30 victorias |
| 30, 60 y 120 Hz | misma cuenta; diferencia de posición < 0,01 |
| Salto del auto al pasar de 8 a 16 bits | 0,00 px |
| `km score` con los módulos nuevos | 71,6 (hoy 69,6) |

El bot anticolisión de 8 bits que ya tiene `verify.mjs` gana solo 27/30 si se usa en 16 bits. Usar el de `balance.mjs`.

## 2. Decisiones cerradas

1. **Original, no copia:** sin nombre, logo, música ni sprites de *OutRun*, Sega o Ferrari. Tampoco esos nombres en código o UI.
2. **La física no cambia de tacto:** la carretera pasa de 220 a 272 px de media calzada junto al auto; los valores laterales se escalan por 220/272. Carriles: `-0.75, -0.25, 0.25, 0.75`.
3. **Las colinas son solo visuales.** No alteran velocidad ni colisión. Ganancia 1,4 (0,4 con movimiento reducido). Medido: ningún rival a 50 m o menos queda totalmente oculto por una loma.
4. **Franjas pintadas en el asfalto:** se mueven a la velocidad del suelo, no a la del tráfico. Aparecen a 170 m y solo en carriles que estarán libres al llegar.
5. **Sin rebufo.** Una sola novedad por era.
6. **8 bits queda igual:** mismo orden de llamadas a `rng`, misma duración (37,2–43,5 s medidos hasta el segundo arco).

## 3. Archivos

| Archivo | Acción |
|---|---|
| `assets/{engine,road-sim,track,eras,transition}.mjs` | Reemplazar por los de la referencia, tras comparar con `diff` |
| `assets/render/coast-view.mjs` | Copiar. Proyección, colinas y filas visibles |
| `assets/render/coast-world.mjs` | Copiar. Cielo, mar, tierra, asfalto, franjas y costados |
| `assets/render/coast-props.mjs` | Copiar. Palmera, arbusto y cartel |
| `assets/render/coast-cars.mjs` | Copiar. Convertible y tráfico |
| `assets/render/evolution-gate.mjs` | Copiar. Segundo arco |
| `assets/render/sixteen-bit.mjs` | **Crear** (sección 5) |
| `assets/render/transition-view.mjs` | **Crear:** sacar de `main.mjs` `drawArch`, `drawSweepBand`, `renderAnnounce`, `revealDownTo`, `renderWipe` y sumar el segundo arco |
| `assets/music.mjs` | **Crear:** datos de melodías y voces (sección 7) |
| `main.mjs`, `audio.mjs`, `i18n.mjs`, `index.html`, `sw.js`, `feedback.mjs`, `scripts/verify.mjs`, `README.md`, `AGENTS.md` | Editar |

`eight-bit.mjs`: solo exportar `drawHud` y una función `drawEightBitPlayer(ctx, state)`. No agregar comentarios nuevos al código.

## 4. Reglas de juego (ya en la referencia)

| Tema | Valor |
|---|---|
| Arcos / meta | 8, 24 / 48 (`EVOLVE_AT`, `EVOLVE_16_AT`, `META_PASSES`) |
| Velocidad | 180 → 240 km/h en 10 s; con franja, hasta +55 |
| Acercamiento a rivales | 58 → 72 km/h entre 24 y 48 |
| Filas de tráfico | cada 2,1 s, desde 60 m; 1 auto, o 2 con probabilidad 0,3 (0,5 desde 36). Siempre quedan ≥ 2 carriles libres |
| Franja | cada 5,5 s; empuje 1,5 s; +3 puntos; evento `{ type: 'boost', total, bonus }`; `state.boosts` |
| Presentación de la franja | dos franjas a 75 m, en los carriles centrales, antes del primer rival visible |
| Moneda | +2, probabilidad 0,45 |

**Segundo arco, en orden:**

1. Al llegar a 24 en `play`, `startTransition()` llama a `calmRoad()`. Si hay un choque pendiente, espera al `resume`.
2. `calmRoad()`: se van las monedas, los rivales se alejan acelerando, no aparecen más, no hay choques y la pista se endereza en 0,5 s. El auto sigue girando, sin poder llegar al cartel.
3. Tras anuncio y barrido, `changeRoad(sim, COAST_CFG)` conserva posición en pantalla, avance del asfalto, cielo y velocidad. La costa parte con 170 m rectos y planos.

## 5. `sixteen-bit.mjs`

Exporta `drawSixteenBit(ctx, state, { T, hidePlayer, goldBand })`, `drawSixteenBitIcon(ctx, x, y, size)`.

```js
const FOOT = 1.3;

function trafficSprites(state) {
  const road = state.sim;
  return (view) => road.objects
    .filter((item) => item.kind !== 'pad' && item.z > -2.5)
    .map((item) => ({ z: item.z - FOOT, draw: (ctx) => drawItem(ctx, state, view, item) }));
}

function drawItem(ctx, state, view, item) {
  const at = project(view, item.z, lateralOf(state.sim, item.x));
  const ground = project(view, item.z - FOOT).y;
  if (item.kind === 'coin') drawPixelCoin(ctx, at.x, ground - 14 * at.scale, at.scale, state.clock);
  else drawTrafficCar(ctx, at.x, ground, at.scale, item.color, turnFor(view, item.z));
}
```

- `drawCoast(ctx, state, trafficSprites(state))` devuelve `view`. Auto propio: `x = project(view, 0, lateralOf(state.sim)).x`, base en `y = 296`.
- `turnFor`: diferencia de `project(...).x / half` entre `z + 9` y `z + 8`; signo si supera 0,03, si no 0.
- **Pose:** igual que `poseFor` de 8 bits (giro > 0,35).
- **Luces de freno** (`braking: true`): en pasto, en `calming` o cuando `speed` supera el crucero sin empuje activo. En `phase === 'crash'` va la explosión.
- **Humo** (`sim.skid`): dos nubes por rueda trasera, `#ffffff` y `#c8d0e0`, 3 cuadros a 14 Hz, en `x ± 42`, `y = 292`. Con movimiento reducido, un cuadro fijo.
- **Empuje** (`sim.boost > 0`): llamas `#30f0ff`/`#ffffff` de 6 × 10 px en los escapes (`x ± 18`, `y = 288`) y 6 líneas de velocidad en los bordes. Con movimiento reducido, solo llamas fijas. Sin sacudir la cámara ni destello.
- **Parpadeo tras respawn, temblor en pasto y flechas de ayuda:** mismas reglas que 8 bits.
- **HUD:** reutilizar `drawHud`, sombra `#102058`, `TOP` `#ffe068`, puntaje blanco, avance `#30f0ff`. Durante `boost`, velocidad en `#30f0ff`. Mantener 15 px y las mismas posiciones.
- **Rendimiento:** la referencia usa unos 2.250 rectángulos por cuadro. Medir primero en un celular; si baja de 50 FPS, guardar palmeras y autos en lienzos temporales con 12 escalas. No hacerlo antes de medir.

## 6. Transición y `main.mjs`

`renderAnnounce` y `renderWipe` eligen por `state.era`. El camino LCD → 8 bits debe quedar idéntico.

**Anuncio 8 → 16:**

1. `drawEightBit(ctx, st, { T, hidePlayer: true })` y `drawSixteenBit(nextCtx, st, { T, hidePlayer: true })`.
2. `gate = gateRect(createView(st), st.transitionProgress, st.reducedMotion)`.
3. Recortar a `gate.x, gate.y, gate.w, gate.h` y copiar `nextCanvas`: la costa se ve **a través** del arco.
4. `drawGate(ctx, gate, '16 BIT')` y, encima, el F1 completo.
5. `T.evolveBanner` centrado en `y = 56`, 15 px, amarillo con sombra, porque el rótulo del arco lejano es ilegible.

**Barrido 8 → 16:** `wy = progress * SCREEN_H`, desde arriba. Zona revelada: `rect(0, 0, W, wy)` más el rectángulo final del arco (`gateRect(view, 1)`), para que nada ya mostrado retroceda. El F1 se mantiene entero hasta `wy >= 296`; ahí aparece el convertible. Con movimiento reducido: 600 + 400 ms, mismo velo oscuro actual, sin banda de colores.

**Otros cambios:**

- `render()`: `sixteen-bit` → `drawSixteenBit`. Quitar el supuesto `transitionPhase === 'done'` ⇒ 8 bits.
- Era visible: reemplazar el booleano `bitLook` por `visualEra(st)`, que adelanta la siguiente era desde 55 % del barrido. Clases `era-eight-bit` y `era-sixteen-bit`, excluyentes.
- Insignia y avance: `LCD → 8 BIT · n/8`, `8 BIT → 16 BIT · n/24`, `16 BIT · n/48`.
- Resultado: tercer lienzo `carCoast`. Mostrar solo las eras alcanzadas; con victoria, las tres. Al perder en 8 bits, faltantes para 24; en 16 bits, para 48.
- Evento `boost`: `audio.sfx.boost()`. Sumar `boosts` al `meta` de `race_finished`.
- `APP_VERSION`, `feedback.mjs` e `index.html`: `0.3.0`.
- CSS 16 bits: carcasa clara `#f4f0e8`, marco `#30304a`, acentos `#f03878` y `#30b8d8`. Botones con las medidas actuales (≥ 64 px) y sin mover nada al cambiar de era.

**i18n (4 idiomas, mismas claves).** Subtítulo: `1981 → 1991`, también en `attractSub`.

| Clave | es | en | pt | ja |
|---|---|---|---|---|
| `era16` | 16 BIT · 1991 | 16 BIT · 1991 | 16 BIT · 1991 | 16 BIT · 1991 |
| `evolve16` | 8 BIT → 16 BIT | 8 BIT → 16 BIT | 8 BIT → 16 BIT | 8 BIT → 16 BIT |
| `winSub` | Una carrera, tres generaciones | One race, three generations | Uma corrida, três gerações | ひとつの レース、みっつの じだい |

## 7. Audio 16 bits

`audio.update` recibe `track: 'eight-bit' | 'sixteen-bit' | null` en lugar de `music`. Al cambiar de pista: `musicStep = 0`, `nextNote = 0`. La pista nueva entra al 25 % del barrido, como hoy. `setHidden`, silencio y pausa no cambian.

**Voz FM** (`fmTone`): portadora seno; moduladora seno con `frecuencia × ratio`; su ganancia va de `frecuencia × índice` a casi 0 durante la nota. Desconectar los nodos en `onended`.

| Voz | ratio | índice | Duración | Volumen |
|---|---:|---:|---:|---:|
| Bajo | 1 | 3 | 0,13 s | 0,060 |
| Acorde | 2 | 1,5 | 0,16 s | 0,014 por nota |
| Melodía | 3 | 1,2 | 0,24 s | 0,038 |

**Percusión:** bombo seno 150 → 45 Hz, 0,11 s, vol. 0,09; caja ruido pasaaltos 1.800 Hz, 0,09 s, vol. 0,035; platillo ruido pasaaltos 7.000 Hz, 0,03 s, vol. 0,012. Un solo buffer de ruido de 0,25 s, creado una vez. Todo pasa por una ganancia de 0,8 y un `DynamicsCompressor`.

Tema original, 124 BPM (`STEP_S = 0.121`), 4 compases de 16 pasos, notas MIDI, 0 = silencio:

```js
export const COAST_TUNE = {
  step: 0.121,
  roots: [41, 43, 40, 45],
  bass: [0, null, null, 0, 12, null, 7, null, 0, null, null, 0, 12, null, 7, 12],
  chords: [[57, 60, 64], [59, 62, 64], [55, 59, 62], [57, 60, 64]],
  stabs: [3, 6, 11, 14],
  lead: [
    72, 0, 0, 76, 0, 0, 79, 0, 77, 0, 76, 0, 72, 0, 0, 0,
    74, 0, 0, 79, 0, 0, 83, 0, 81, 0, 79, 0, 74, 0, 0, 0,
    76, 0, 0, 79, 0, 0, 83, 0, 86, 0, 83, 0, 79, 0, 76, 0,
    81, 0, 0, 0, 79, 0, 76, 0, 72, 0, 74, 0, 76, 0, 0, 0,
  ],
  kick: [0, 4, 8, 12],
  snare: [4, 12],
  hat: [2, 6, 10, 14],
};
```

En `bass`, el número se suma a la raíz del compás. La melodía suena una vuelta sí y una no.

- **Motor:** triángulo + sierra, `52 + pace × 62` Hz, filtro 520–900 Hz. Con empuje, +12 % de frecuencia.
- **`sfx.boost`:** barrido FM 440 → 1.320 Hz en 0,22 s más nota 1.760 Hz; vol. máximo 0,06.
- **Derrape 16 bits:** ruido pasabanda 1.400 Hz en vez de sierra, vol. 0,02.

## 8. `sw.js`

`CACHE = 'classic-racing-v7'`. Agregar a `FILES`: `music.mjs`, `render/sixteen-bit.mjs`, `render/coast-view.mjs`, `render/coast-world.mjs`, `render/coast-props.mjs`, `render/coast-cars.mjs`, `render/evolution-gate.mjs`, `render/transition-view.mjs`.

## 9. `scripts/verify.mjs`

**Actualizar los que hoy suponen un solo arco:**

- Versión `0.3.0`, subtítulo, `META_PASSES === 48`, `EVOLVE_16_AT === 24`, cadena y orden de eras, lista de caché y revisión de «sin menciones de IA» sobre los archivos nuevos.
- Anuncios: exactamente `lcd→eight-bit` en 8 y `eight-bit→sixteen-bit` en 24. Secuencia de fases `none, announce, wipe, done, announce, wipe, done`. `evolutions === 2`.
- Revisiones de texto que buscaban funciones de transición en `main.mjs`: apuntarlas a `transition-view.mjs`, sin debilitarlas.
- Duración de 8 bits: medir desde `evolve_done` a 8 bits hasta el **segundo `evolve_announce`**, no hasta `win`. Sigue en 35–45 s.
- Reemplazar el bot de carretera por `road()` de `balance.mjs`.
- `maxSeconds` de partidas completas: 260.

**Agregar:**

| Control | Criterio |
|---|---|
| Tres eras, semillas 1–30 | 30/30 victorias; `passed === 48` exacto |
| Duración 16 bits | cada partida 28–55 s; mediana 32–44 s |
| Partida completa | cada una 80–125 s; mediana 90–110 s |
| Franjas opcionales | evitándolas, 30/30 victorias |
| Efecto de la franja | +3 una sola vez, velocidad sobre crucero y vuelta a crucero en < 3 s |
| Franja honesta | al aparecer, ningún rival previsto entre −4 y 26 m en su carril al llegar |
| Paso siempre posible | ninguna fila de 16 bits con más de 2 autos |
| Sin tocar nada desde 24 | 0/30 victorias |
| Segundo cruce | vidas, puntaje y adelantamientos iguales; 0 choques aun girando a un lado todo el cruce, normal y reducido |
| Dos rivales a la vez en 23 | queda en 24, un solo arco |
| Choque pendiente en 24 | arco solo después de `resume` |
| Pausa y reinicio en el segundo anuncio y barrido | se congela y retoma; reinicio vuelve a LCD con `sim.cfg === ROAD` |
| Continuidad 8 → 16 | salto del auto ≤ 1 px en x = −0,94, −0,4, 0,6 y 1,02 |
| Frecuencia | 30/60/120 Hz: mismas cuentas, x < 0,05, distancia < 2 m |
| Pista | suma de desniveles 0; primeros 170 m planos y rectos |
| Visibilidad en lomas | cada 5 m de la vuelta, el techo de un rival a 10–50 m sobresale ≥ 2 px |
| Movimiento reducido | segundo cruce 1,0 ± 0,05 s; colinas 0,4; mar inmóvil |
| Dibujo | sin `NaN`; `hidePlayer` oculta el rojo `#e01828`; se dibujan franjas y los 5 colores de tráfico |
| Presupuesto | < 3.000 rectángulos por cuadro en toda la vuelta |
| AFK desde LCD | se mantiene 300/300 sin ganar |

## 10. Orden de trabajo y cierre

1. Respaldar la carpeta. Copiar núcleo de la referencia y adaptar `verify.mjs`: `VERIFY OK` antes de tocar el dibujo.
2. Render 16 bits, luego transición, luego DOM/i18n/CSS, audio y caché.
3. Actualizar `README.md` y `AGENTS.md`: tres eras, meta 48 y propiedades nuevas.
4. Ejecutar:

```powershell
node scripts/verify.mjs
km score . --format short
```

Aceptación: `VERIFY OK`, `km` ≥ 69,6 y revisión en Chrome (`http://localhost:8080`) a 390 px y escritorio: ambos cruces, pausa en cada uno, movimiento reducido, choque, victoria, derrota en cada era, 4 idiomas y sin errores en consola. Fluidez y sonido se validan en celular real; sin eso, declararlos `NO PROBADO`.

**Fuera de alcance:** 32 bits, rutas alternativas, rebufo, selector de canciones, telemetría del servidor y publicar en `ggerena.cl`.
