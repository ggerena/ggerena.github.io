# Classic Racing (`v0.8.30`)

Juego web de carreras que muestra la evolución de los videojuegos de carreras cruzando un arco de evolución en plena carrera. Cubre **CRT (1974) → Noche (1976) → Mónaco (1979) → Rally (1980) → LCD (1981) → Turbo (1981) → Fórmula (1985) → Costa (1991) → Derrape (1993) → Óvalo (1994) → Antigravedad (1995) → Pradera (1997)**. Los niveles de 2001 a 2004 quedan archivados para la próxima actualización «Era PS2».

- Identificador: `classic-racing`
- Versión visible: `v0.8.30`
- Canvas lógico: `440 × 320`

## Cómo se juega

Tocar el año sobre la pantalla pausa la carrera y permite elegir cualquiera de los niveles ya alcanzados. Empezar desde un nivel que no sea el primero es una **práctica**: no guarda récord ni cuenta como carrera completa.

- **1974 · CRT**: vista desde arriba en blanco y negro. Tras los primeros autos aparecen aceite (el primer resbalón no quita vidas) y un camión largo. El motor suma un pulso retro que sigue la velocidad real (90-110 km/h) con un cambio automático LO a HI. 14 adelantamientos.
- **1976 · Noche**: primera persona; los postes anuncian las curvas. 8 adelantamientos. El motor simula 4 marchas con armónicos medios y el capó clásico de alto contraste queda fijo abajo.
- **1979 · Mónaco**: primer color, con un puente anunciado que cierra un carril. 12 adelantamientos.
- **1980 · Rally**: laberinto visto desde arriba. El auto avanza solo y el mapa queda fijo y se desplaza bajo el auto, como en los laberintos de 1980; se maneja con dos botones (`↶` / `↷`, `←` / `→`, cruceta o stick, tocar o deslizar a un lado): cada toque reserva un giro de 90° visto desde el auto, que se toma en el primer cruce que lo permita y se marca con una flecha sobre la calle elegida. Sin tocar nada sigue recto, y en las curvas con una sola salida gira solo. Hay que tomar **10 banderas** esquivando 4 rocas y autos rojos que persiguen (el segundo aparece tras 8 banderas). El radar muestra las banderas que faltan, tu auto y los rojos.
- **1981 · LCD**: la pantalla se achica dentro de una consola portátil. 36 adelantamientos en tres carriles.
- **1981 · Turbo**: ciudad, túnel y costa. 16 adelantamientos.
- En **Fórmula** la conducción es continua, con curvas que empujan el auto hacia afuera. El pasto frena y no suma adelantamientos; chocar el cartel lateral cuesta una vida.
- Al completar cada nivel aparece un arco y cambia la era sin detener la carrera (cruce seguro, sin obstáculos).
- La era **Fórmula** agrega colores, música de onda cuadrada y motor.
- Tras 20 adelantamientos en Fórmula llega **Costa**: costa con colinas, cuatro carriles, tres botellas de **nitro** opcionales (+3 puntos cada una) y música FM.
- Tras 28 adelantamientos en Costa llega **Derrape**: circuito poligonal con ciudad, túnel, viaducto y acantilado, y música techno. Mantener el giro hacia adentro en una curva rápida inicia un **derrape** (+1 punto cada 0,4 s, hasta 6 por curva), con humo breve al perder adherencia y sin frenazo. Tocar a un rival solo resta velocidad; el muro quita una vida.
- **1994 · Óvalo** (tras 32 adelantamientos): curvas peraltadas, tribunas y costa, +1 vida con máximo de 3. Seguir la **estela** celeste de un rival durante un instante da un impulso y +3 puntos (una vez por rival). El roce lateral no quita vidas; un golpe fuerte abolla el auto y lo deja más lento 3 s. 28 adelantamientos.
- **1995 · Antigravedad**: naves sobre una pista elevada en una ciudad al atardecer, con muchas franjas de aceleración. Rozar el muro lateral hace perder velocidad, pero no vidas. 26 adelantamientos.
- **1997 · Pradera**: pradera con niebla suave, +1 vida; 30 adelantamientos. Cierra la carrera activa.
- Los niveles **2001 · Lluvia**, **2002 · Touge**, **2003 · Calle** y **2004 · Cumbre** están archivados: conservan su código, caminos, música y dibujantes (`ARCHIVED` en `assets/eras.mjs`) para la próxima actualización «Era PS2», pero no forman parte de la carrera. Al ganar se anuncia «Próximamente: 2001–2004».
- El nivel **2025 · HD** también está archivado: su código, música y dibujo se conservan, pero no forma parte de la carrera.
- Los rivales se mueven dentro de su carril y algunos cambian de carril a lo lejos; mantienen su línea cuando están cerca.
- En CRT y Mónaco el auto se desplaza de lado sin girar, y en Noche el capó queda fijo.
- La carrera clásica se gana al alcanzar **260 puntos de avance** en total (250 adelantamientos más las 10 banderas de Rally). Tienes **3 vidas**: cada choque que quita una avisa cuántas quedan y la carrera sigue en el mismo nivel; al perder la tercera termina. Desde 1976, la derrota ofrece **practicar** ese nivel con 3 vidas y sin récord.
- Classic es el único modo de juego; no hay selector de modo.
- Al terminar, el resultado muestra el año alcanzado y los últimos 5 autos. **Compartir** envía o copia «Llegué hasta <AÑO> en Classic Racing — ¿Hasta qué año llegas tú?» y el enlace. Si pierdes, dice con qué chocaste, en qué nivel y cuánto faltó, sin revelar el año siguiente.

### Controles

- Dos botones grandes en pantalla (`◄` / `►`, ≥ 64 px de alto).
- Teclado: `←` / `A` y `→` / `D` para mover, `Espacio` / `Enter` para iniciar, `P` / `Escape` para pausar.
- Control (Gamepad API, p. ej. 8BitDo): cruceta o stick izquierdo para mover; `A` o `Start` para jugar o reintentar; `Start` o `Select` para pausar; `B`, `X` o `Y` para cambiar la cámara desde Derrape.
- En celular horizontal la pantalla queda al centro, con un botón a cada lado.
- La pulsación que inicia la carrera ya gira el auto.
- En celular vertical el juego se alinea arriba, para dejar libre el tercio inferior.
- Gesto táctil sobre la pantalla: toque a izquierda/derecha o deslizamiento lateral.
- En todos los niveles menos el LCD, mantener presionado un botón, una tecla o una mitad de la pantalla gira de forma continua.
- Botones auxiliares: sonido, pausa/reinicio, instalar app y selector de idioma (ES / EN / PT-BR / JA / KO / ZH).
- La opinión anónima se abre con `💬 Opina` al centro de la barra de botones, siempre visible y con el estilo de los demás botones.
- Al entrar a cada nivel se muestra su objetivo. Si la ventana pierde el foco, la carrera queda en pausa.
- Con `prefers-reduced-motion` la transición dura 400 ms y no usa destellos.

## Ejecutar y verificar

```powershell
node scripts/verify.mjs          # suite completa
node scripts/verify.mjs --quick  # sin las simulaciones largas de carrera completa
```

Comprueba sintaxis, manifiesto PWA, service worker, textos en los seis idiomas, los 11 cruces en su umbral, meta a 260, los seis niveles de 1974 a 1981, marcador y resultado sin adelantar años, cruce sin choques conservando vidas/puntaje/carril, pausa y reinicio durante el cruce, 300 simulaciones sin input que nunca ganan y, en Fórmula, duración de 40–55 s, derrota sin input, pasto sin adelantamientos, consistencia a 30/60/120 Hz y cruce sin salto del auto; en Costa, duración, franjas, segundo cruce, lomas, movimiento reducido y presupuesto de dibujo; en Derrape, derrape, tercer cruce, imagen del circuito y marcadores; desde el Óvalo, duración, dificultad, vida extra, cruces y música; estela, roces y nitro; cuneta de 2002; trazada de 2004; y el botón Compartir.

Para probar en local sirve la carpeta como sitio estático (por ejemplo `python -m http.server 8080`) y abre `http://localhost:8080`.

## Estructura

| Archivo | Rol |
| --- | --- |
| `index.html` | Carcasa, estilos y controles |
| `assets/main.mjs` | Cableado general, bucle y composición de la transición |
| `assets/engine.mjs` | Núcleo puro del juego (sin DOM) |
| `assets/eras.mjs` | Reglas de cada era y dificultad |
| `assets/transition.mjs` | Tiempos y fases de los cruces |
| `assets/track.mjs` | Circuito por distancia y curvatura |
| `assets/road-sim.mjs` | Simulación continua de todos los niveles menos el LCD (sin DOM) |
| `assets/road-cfgs.mjs`, `assets/road-hazards.mjs`, `assets/road-rivals.mjs` | Ajustes de pista por nivel; aceite y puente; movimiento de los rivales |
| `assets/render/topdown.mjs` | Vista desde arriba de 1974 y 1979, y base de 1980 |
| `assets/rally-maze.mjs`, `assets/render/maze.mjs` | Laberinto de 1980: reglas (sin DOM); dibujo y radar |
| `assets/render/night.mjs`, `assets/render/turbo.mjs` | Noche de 1976 y Turbo de 1981 |
| `assets/render/handheld.mjs` | Consola portátil que enmarca el LCD |
| `assets/render/arcade-hud.mjs` | Marcador y avisos de los niveles de 1974 a 1981 |
| `assets/render/road-projection.mjs` | Proyección de profundidad a pantalla |
| `assets/render/lcd.mjs` | Renderizador LCD monocromático |
| `assets/render/eight-bit.mjs` | Renderizador Fórmula (pixel art en Canvas) |
| `assets/render/eight-bit-world.mjs` | Proyección trasera y paisaje Fórmula |
| `assets/render/eight-bit-cars.mjs` | Autos y choque Fórmula |
| `assets/render/sixteen-bit.mjs` | Renderizador Costa: auto, HUD y efectos |
| `assets/render/coast-*.mjs` | Proyección, cielo, mar y arena, costados, autos y marcadores Costa |
| `assets/render/coast-car-art.mjs` | Dibujo por piezas de los autos Costa, en 3 poses |
| `assets/render/pixel-runs.mjs` | Sprites generados una vez y dibujados por tramos |
| `assets/render/thirty-two-bit.mjs` | Renderizador Derrape: junta mundo, tráfico, auto y marcadores |
| `assets/render/raster.mjs` | Dibujante de triángulos con profundidad, luz, niebla y texturas |
| `assets/render/poly-car.mjs` | Modelos 3D de los autos |
| `assets/render/apex-*.mjs` | Cámara, texturas, cielo, escenario, efectos y marcadores Derrape |
| `assets/render/apex-oval.mjs`, `assets/render/apex-antigrav.mjs` | Mundos del Óvalo y de Antigravedad, sobre el mismo dibujante de Derrape |
| `assets/render/glide-street.mjs` | Mundo de Calle |
| `assets/render/glide-summit.mjs`, `assets/render/summit-art.mjs`, `assets/render/summit-line.mjs` | Mundo de Cumbre: paisaje, dibujos y trazada pintada |
| `assets/render/glide-touge.mjs`, `assets/road-gutter.mjs` | Mundo de Touge y apoyo en la cuneta |
| `assets/render/cat-cliff.mjs` | Acantilado tallado del Óvalo |
| `assets/road-line.mjs` | Trazada de 2004: posición, premio y marcha sugerida |
| `assets/road-hits.mjs` | Choques propios de cada nivel desde 1993 |
| `assets/tricks.mjs` | Avisos de estela, roce, nitro y cuneta |
| `assets/arcade-tunes.mjs` | Temas de Óvalo, Antigravedad, Touge, Calle y Cumbre |
| `assets/render/glide*.mjs` | Dibujo suavizado de Pradera, Lluvia y HD: pista, autos, paisaje, luces y marcadores |
| `assets/render/bakery.mjs` | Prepara los sprites suaves de a poco |
| `assets/era-ui.mjs` | Dibujante, ícono y nitidez de cada era |
| `assets/share.mjs` | Texto, enlace y envío del resultado |
| `assets/objective.mjs` | Objetivo de cada nivel y causa de la derrota |
| `assets/records.mjs` | Récord guardado de Classic |
| `assets/render/evolution-gate.mjs` | Arcos de evolución |
| `assets/render/transition-view.mjs` | Composición de los once cruces |
| `assets/input.mjs` | Botones, teclado y gestos |
| `assets/gamepad.mjs` | Lectura del control |
| `assets/audio.mjs` | Sonido sintetizado con WebAudio |
| `assets/fm-band.mjs` | Banda FM de Costa: melodía, piano, bajo y batería |
| `assets/rave-band.mjs` | Banda techno de Derrape |
| `assets/club-band.mjs`, `assets/club-tunes.mjs` | Banda y temas de Pradera, Lluvia y HD |
| `assets/band-kit.mjs` | Mezcla, percusión y sintetizador comunes desde Costa |
| `assets/music.mjs` | Melodías y voces de Rally, Turbo, Fórmula, Costa y Derrape |
| `assets/i18n.mjs` | Textos ES / EN / PT-BR / JA / KO / ZH |
| `assets/telemetry.mjs` | Registro de eventos y métricas |
| `assets/pwa.mjs` | Instalación y aviso de versión nueva |
| `assets/version.mjs` | Versión visible |
| `assets/feedback.mjs` | Modal de opinión anónima |
| `scripts/verify.mjs` | Punto de entrada de la verificación |
| `scripts/tests/` | Pruebas por tema; `core.mjs` y `dom-harness.mjs` son ayudas comunes |
| `scripts/build_icons.py` | Genera los íconos PWA |
| `sw.js`, `manifest.webmanifest` | Soporte PWA (caché `classic-racing-*`) |

## Datos locales

Claves de `localStorage`: `classicRacingLang`, `classicRacingBestV2` (récord de Classic), `classicRacingCamera`, `classicRacingMute`. Las claves antiguas (`classicRacingMode`, `classicRacingBestEraRunV2`, `classicRacingBest`, `classicRacingBestEraRun`) quedan guardadas aparte y no se leen; un modo `era-run` guardado se ignora.
