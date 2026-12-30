# Classic Racing — History of Racing Games

> Diseñado con **Astra (`gpt-6.3-astra`)** el 23-12-2026 como proyecto independiente basado en `C:\Users\gery_\Code\mine\turbo-81` (sin modificar TURBO 81).

**Concepto central:** el jugador atraviesa un **arco de evolución** en plena carrera y ve cómo la misma carretera evoluciona bajo sus ruedas sin detener la partida. El primer salto —de LCD monocromático a 8 bits en colores— debe ser el momento que quiera mostrarle a otra persona.

---

## 1. Concepto y alcance

Una carrera que recorre la historia de los videojuegos de autos: empieza en una consola portátil de segmentos y termina conduciendo en un mundo tridimensional de polígonos simples. Cada generación mejora tres cosas a la vez: presentación visual, sonido y una mecánica de conducción.

| Era | Presentación | Sonido | Novedad jugable |
| --- | --- | --- | --- |
| **LCD · 1981** | Pantalla verdosa, segmentos negros y carcasa física | Pitidos piezoeléctricos | Esquivar rivales en tres carriles |
| **8 bits · 1985** | Pixel art de colores, árboles y asfalto animado | Melodía de onda cuadrada y motor | Recoger monedas siguiendo rutas opcionales |
| **16 bits · 1991** | Perspectiva profunda, curvas y fondos con varias capas | Música con bajo y percusión | Aprovechar franjas de aceleración |
| **32 bits · 1995** | Autos poligonales, carretera tridimensional y cámara de persecución | Motor dinámico y música instrumental retro | Derrape automático al tomar correctamente una curva |

- **MVP recomendado (Fase 1):** dos eras (**LCD → 8 bits**) para comprobar la idea central con una transición memorable. Cuatro eras son el objetivo de la primera versión completa.

---

## 2. Cómo evolucionar entre sistemas

### 2.1. Activación

| Alternativa | Ventaja | Riesgo | Decisión |
| --- | --- | --- | --- |
| Cambio inmediato al alcanzar un puntaje | Sencillo de implementar | Puede sorprender durante una maniobra | Descartar como efecto visible |
| Botón `EVOLVE` | El jugador decide cuándo evolucionar | Agrega un tercer control y distrae | Reservar para experimentos |
| **Arco de evolución** | Anticipa el cambio y lo integra a la carrera | Requiere coordinar pista y efectos | **Recomendada** |

- El motor cuenta los autos adelantados. Al alcanzar el objetivo, aparece un arco que cruza los tres carriles (el jugador siempre lo atraviesa).
- Progreso visible desde el inicio (`LCD → 8 BIT · 4/8`).
- Anuncio del arco ~2 s antes, con tramo de transformación despejado de obstáculos.
- Control lateral activo durante todo el cruce; se conservan vidas, puntaje, carril, récord y progreso.
- Si hay un choque pendiente, se espera la recuperación antes de mostrar el arco.

### 2.2. La transformación visual y sonora

**La carretera del futuro ya se ve al otro lado del arco.**

| Momento | Imagen | Audio |
| --- | --- | --- |
| **−2 s** | Aparece el arco con la generación siguiente; detrás se distingue la nueva carretera. | Tres notas ascendentes con el sonido de la era actual |
| **0–200 ms** | El auto cruza el arco. Una línea de color barre la pantalla desde el horizonte. | Breve sonido de encendido |
| **200–600 ms** | Asfalto, árboles, rivales y auto adoptan la nueva presentación. | El pitido se transforma en el primer compás musical |
| **600–900 ms** | Carcasa e indicadores cambian de estilo. Aparece `8 BIT`. | Entra el motor de la nueva generación |
| **900–1.800 ms** | Carretera despejada y primera presentación de la novedad jugable. | Música normal de carrera |

- El auto queda anclado en la misma posición y los botones mantienen su ubicación.
- **Alternativa económica / movimiento reducido:** encendido de consola de 400 ms con breve oscurecimiento y sonido característico (sin destellos blancos intensos ni pantallas de carga).

### 2.3. Ritmo de carrera (~2 minutos completa)

| Tramo | Adelantamientos acumulados | Duración objetivo |
| --- | ---: | ---: |
| LCD | 0–8 | 15–20 s |
| 8 bits | 8–24 | 25–35 s |
| 16 bits | 24–48 | 30–40 s |
| 32 bits | 48–80 | 35–45 s |

- En el MVP (Fase 1), la meta está en **24 adelantamientos**.
- Al ganar: postal con el mismo auto representado en todas las generaciones recorridas, puntaje y botón de reinicio.
- Al perder: generación alcanzada y cuántos adelantamientos faltaron para evolucionar.

---

## 3. Controles para celular vertical

Se conservan los **dos botones grandes** de TURBO 81 durante toda la carrera (≥64 px de alto, jugable con una mano, dos manos o teclado, sin inclinación ni multitáctil):

| Acción | LCD | 8 bits | 16 bits | 32 bits |
| --- | --- | --- | --- | --- |
| Tocar izquierda/derecha | Saltar un carril | Desplazamiento animado | Cambio suave de carril | Giro con inclinación del auto |
| Acelerar | Automático | Automático | Automático | Automático |
| Esquivar | Tres carriles | Tres carriles | Tres carriles curvos | Tres trayectorias en pista 3D |
| Acción especial | Ninguna | Pasar sobre monedas | Pasar sobre aceleradores | Entrar al carril indicado antes de la curva |

- Cada mecánica nueva se presenta primero en un tramo seguro y nunca castiga al jugador por ignorar monedas, aceleradores o derrapes.

---

## 4. Arquitectura técnica

Proyecto independiente en `C:\Users\gery_\Code\mine\classic-racing` (TURBO 81 intacto).

- **Base reutilizable de TURBO 81:** `engine.mjs` (`createGame(rng)`, `passed` separado de `score`, `update(dt)`), render Canvas 2D, síntesis WebAudio y `scripts/verify.mjs`.
- **Núcleo único + renderizadores por era:** `assets/engine.mjs`, `eras.mjs`, `transition.mjs`, `input.mjs`, `audio.mjs`, `main.mjs`, y `assets/render/{lcd,eight-bit,sixteen-bit,thirty-two-bit}.mjs`, más `i18n.mjs`, `telemetry.mjs`, `feedback.mjs`.
- **Estado adicional:** `era`, `nextEra`, `transitionPhase`, `transitionProgress`, `distance`, `lanePosition`, `pickups`, `curve`.
- Durante el cruce se dibujan ambas eras desde el mismo estado con una máscara que barre la carretera (simulación única por cuadro; colisiones siempre por carril lógico).
- **Tecnología:** Canvas 2D para LCD, 8 bits y 16 bits; para 32 bits, comparar proyección poligonal en Canvas 2D vs WebGL en celular real.

---

## 5. Fases de implementación delegables

### Fase 1 — `v0.1.0` · LCD → 8 bits (MVP)
- Base independiente en `C:\Users\gery_\Code\mine\classic-racing`.
- Render LCD + controles extraídos de TURBO 81, 3 vidas, dificultad inicial.
- Arco de evolución (tras 8 adelantamientos), transformación en vivo con barrido y cambio musical.
- Era 8 bits con monedas opcionales, meta en 24 adelantamientos, resultado y reinicio.
- SemVer visible, ES/EN/PT-BR/JA, PWA y feedback propio (`classic-racing`).
- **Criterios:** arco único tras el 8.º adelantamiento; cruce conserva vidas/puntaje/carril sin choques posibles; pausa/reinicio seguros durante cruce; 300 simulaciones sin input nunca ganan; responsive a 390 px y celular real.

### Fase 2 — `v0.2.0` · 16 bits
- Perspectiva, curvas, fondos con paralaje, aceleradores opcionales y música con percusión.
- Transición 8 bits → 16 bits (meta en 48 adelantamientos), garantizando trayectoria siempre alcanzable.

### Fase 3 — `v0.3.0` · 32 bits y pulido
- Autos poligonales, cámara de persecución, derrape automático y meta en 80 adelantamientos.
- Postal final con las 4 generaciones, optimización (objetivo 60 FPS, mínimo 30 FPS en celular) y validación visual con Astra antes de publicar.

---

## 6. Telemetría y publicación

- Identificador `classic-racing` y ruta `/games/classic-racing/`.
- Agregar `classic-racing` a `ALLOWED_GAMES` en `C:\Users\gery_\Code\mine\game-telemetry\src\index.js` antes de publicar.
- Medir inicio, llegada a cada era, transición completada, fin de carrera/era alcanzada, nueva partida y feedback anónimo.
- Cumplir `km score diff` sin bajar puntaje antes de publicar.
