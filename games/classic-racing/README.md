# Classic Racing (`v0.8.17`)

Juego web de carreras que muestra la evolución de los videojuegos de carreras cruzando un arco de evolución en plena carrera. Cubre **CRT (1974) → Noche (1976) → Mónaco (1979) → Rally (1980) → LCD (1981) → Turbo (1981) → 8 bits (1985) → 16 bits (1991) → 32 bits (1993) → Óvalo (1994) → Antigravedad (1995) → 64 bits (1997) → 128 bits (2001) → Calle (2003) → Cumbre (2004)**.

- Identificador: `classic-racing`
- Versión visible: `v0.8.17`
- Canvas lógico: `440 × 320`

## Cómo se juega

Tocar el año sobre la pantalla pausa la carrera y permite elegir cualquiera de los niveles ya alcanzados. Empezar desde un nivel que no sea el primero es una **práctica**: no guarda récord ni cuenta como carrera completa.

- **1974 · CRT**: vista desde arriba en blanco y negro. Tras los primeros autos aparecen aceite (el primer resbalón no quita vidas) y un camión largo. El motor suma un pulso retro que sigue la velocidad real (90-110 km/h) con un cambio automático LO a HI. 8 adelantamientos.
- **1976 · Noche**: primera persona; los postes anuncian las curvas. Se avanza por tiempo (18 s). El motor simula 4 marchas con armónicos medios y el capó clásico de alto contraste queda fijo abajo.
- **1979 · Mónaco**: primer color, con un puente anunciado que cierra un carril. 8 adelantamientos.
- **1980 · Rally**: laberinto visto desde arriba. El auto avanza solo y el mapa queda fijo y se desplaza bajo el auto, como en los laberintos de 1980; se maneja con cuatro direcciones (▲▼◄►, flechas/WASD, cruceta o stick, deslizar o tocar) y la orden se toma en el primer cruce que la permita. Hay que tomar **10 banderas** esquivando 4 rocas y autos rojos que persiguen (el segundo aparece tras 8 banderas). El radar muestra las banderas que faltan, tu auto y los rojos.
- **1981 · LCD**: la pantalla se achica dentro de una consola portátil. 18 adelantamientos en tres carriles.
- **1981 · Turbo**: ciudad, túnel y costa. 8 adelantamientos.
- En **8 bits** la conducción es continua, con curvas que empujan el auto hacia afuera. El pasto frena y no suma adelantamientos; chocar el cartel lateral cuesta una vida.
- Al completar cada nivel aparece un arco y cambia la era sin detener la carrera (cruce seguro, sin obstáculos).
- La era **8 bits** agrega colores, música de onda cuadrada, motor y monedas opcionales (+2 puntos cada una).
- Tras 16 adelantamientos en 8 bits llega **16 bits**: costa con colinas, cuatro carriles, tres botellas de **nitro** opcionales (+3 puntos cada una) y música FM.
- Tras 26 adelantamientos en 16 bits llega **32 bits**: circuito poligonal con ciudad, túnel, viaducto y acantilado, y música techno. Mantener el giro hacia adentro en una curva rápida inicia un **derrape** (+1 punto cada 0,4 s, hasta 6 por curva), con humo breve al perder adherencia y sin frenazo. Tocar a un rival solo resta velocidad; el muro quita una vida.
- **1994 · Óvalo** (tras 32 adelantamientos): curvas peraltadas, tribunas y costa, +1 vida con máximo de 3. Seguir la **estela** celeste de un rival durante un instante da un impulso y +3 puntos (una vez por rival). El roce lateral no quita vidas; un golpe fuerte abolla el auto y lo deja más lento 3 s. 26 adelantamientos.
- **1995 · Antigravedad**: naves sobre una pista elevada en una ciudad al atardecer, con muchas franjas de aceleración. Un **muro de energía** cierra un carril de la orilla; se anuncia con texto, flecha y cruces rojas en la pista. 24 adelantamientos.
- **1997 · 64 bits** (pradera con niebla suave, +1 vida) y **2001 · 128 bits** (ciudad lluviosa con reflejos; dos pasadas al ras dan un impulso): 28 adelantamientos cada uno.
- **2003 · Calle**: carrera nocturna por avenida, puerto y autopista mojada, +1 vida. Pasar **rozando** a un rival da +1 punto y llena una celda; con tres se dispara el **nitro** (+3 puntos). 26 adelantamientos.
- **2004 · Cumbre**: circuito de montaña a pleno sol. Seguir la **trazada** pintada en el asfalto (afuera, vértice y afuera) durante una curva da +24 km/h por 1,4 s y +3 puntos. Es opcional; un roce, un choque o salirse al pasto anulan esa curva. El tablero sugiere la marcha según la curva que viene. 30 adelantamientos.
- El nivel **2025 · HD** está archivado: su código, música y dibujo se conservan (`ARCHIVED` en `assets/eras.mjs`), pero no forma parte de la carrera, que cierra en 2004.
- Los rivales se mueven dentro de su carril y algunos cambian de carril a lo lejos; mantienen su línea cuando están cerca.
- En CRT y Mónaco el auto se desplaza de lado sin girar, y en Noche el capó queda fijo.
- La carrera clásica se gana al alcanzar **292 puntos de avance** en total (adelantamientos más las 10 banderas de Rally). Tienes **3 vidas**.
- **Era Run** recorre las 15 eras en vueltas de 15 s: cerca de 4,5 minutos.
- Al terminar, el resultado muestra el año alcanzado y los últimos 5 autos. **Compartir** envía o copia «Llegué hasta <AÑO> en Classic Racing — ¿Hasta qué año llegas tú?» y el enlace. Si pierdes, dice con qué chocaste, en qué nivel y cuánto faltó, sin revelar el año siguiente.

### Controles

- Dos botones grandes en pantalla (`◄` / `►`, ≥ 64 px de alto).
- Teclado: `←` / `A` y `→` / `D` para mover, `Espacio` / `Enter` para iniciar, `P` / `Escape` para pausar.
- Control (Gamepad API, p. ej. 8BitDo): cruceta o stick izquierdo para mover; `A` o `Start` para jugar o reintentar; `Start` o `Select` para pausar; `B`, `X` o `Y` para cambiar la cámara desde 32 bits.
- En celular horizontal la pantalla queda al centro, con un botón a cada lado.
- La pulsación que inicia la carrera ya gira el auto.
- En celular vertical el juego se alinea arriba, para dejar libre el tercio inferior.
- Gesto táctil sobre la pantalla: toque a izquierda/derecha o deslizamiento lateral.
- En todos los niveles menos el LCD, mantener presionado un botón, una tecla o una mitad de la pantalla gira de forma continua.
- Botones auxiliares: sonido, pausa/reinicio, opinión anónima, instalar app y selector de idioma (ES / EN / PT-BR / JA / KO / ZH).
- Al entrar a cada nivel se muestra su objetivo. Si la ventana pierde el foco, la carrera queda en pausa.
- Con `prefers-reduced-motion` la transición dura 400 ms y no usa destellos.

## Ejecutar y verificar

```powershell
node scripts/verify.mjs
```

Comprueba sintaxis, manifiesto PWA, service worker, textos en los cuatro idiomas, los 14 cruces en su umbral, meta a 292, los seis niveles de 1974 a 1981, marcador y resultado sin adelantar años, cruce sin choques conservando vidas/puntaje/carril, pausa y reinicio durante el cruce, 300 simulaciones sin input que nunca ganan y, en 8 bits, duración de 35–48 s, derrota sin input, pasto sin adelantamientos, consistencia a 30/60/120 Hz y cruce sin salto del auto; en 16 bits, duración, franjas, segundo cruce, lomas, movimiento reducido y presupuesto de dibujo; en 32 bits, derrape, tercer cruce, imagen del circuito y marcadores; desde el Óvalo, duración, dificultad, vida extra, cruces y música; estela, muro de energía (siempre queda una salida), roces y nitro; trazada de 2004; y el botón Compartir.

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
| `assets/render/eight-bit.mjs` | Renderizador 8 bits (pixel art en Canvas) |
| `assets/render/eight-bit-world.mjs` | Proyección trasera y paisaje 8 bits |
| `assets/render/eight-bit-cars.mjs` | Autos, monedas y choque 8 bits |
| `assets/render/sixteen-bit.mjs` | Renderizador 16 bits: auto, HUD y efectos |
| `assets/render/coast-*.mjs` | Proyección, cielo, mar y arena, costados, autos y marcadores 16 bits |
| `assets/render/coast-car-art.mjs` | Dibujo por piezas de los autos 16 bits, en 3 poses |
| `assets/render/pixel-runs.mjs` | Sprites generados una vez y dibujados por tramos |
| `assets/render/thirty-two-bit.mjs` | Renderizador 32 bits: junta mundo, tráfico, auto y marcadores |
| `assets/render/raster.mjs` | Dibujante de triángulos con profundidad, luz, niebla y texturas |
| `assets/render/poly-car.mjs` | Modelos 3D de los autos |
| `assets/render/apex-*.mjs` | Cámara, texturas, cielo, escenario, efectos y marcadores 32 bits |
| `assets/render/apex-oval.mjs`, `assets/render/apex-antigrav.mjs` | Mundos del Óvalo y de Antigravedad, sobre el mismo dibujante de 32 bits |
| `assets/render/glide-street.mjs` | Mundo de Calle |
| `assets/render/glide-summit.mjs`, `assets/render/summit-art.mjs`, `assets/render/summit-line.mjs` | Mundo de Cumbre: paisaje, dibujos y trazada pintada |
| `assets/road-line.mjs` | Trazada de 2004: posición, premio y marcha sugerida |
| `assets/road-hits.mjs` | Choques propios de cada nivel desde 1993 |
| `assets/tricks.mjs` | Avisos de estela, muro, roce y nitro |
| `assets/arcade-tunes.mjs` | Temas de Óvalo, Antigravedad, Calle y Cumbre |
| `assets/render/glide*.mjs` | Dibujo suavizado de 64, 128 y HD: pista, autos, paisaje, luces y marcadores |
| `assets/render/bakery.mjs` | Prepara los sprites suaves de a poco |
| `assets/era-ui.mjs` | Dibujante, ícono y nitidez de cada era |
| `assets/share.mjs` | Texto, enlace y envío del resultado |
| `assets/objective.mjs` | Objetivo de cada nivel y causa de la derrota |
| `assets/records.mjs` | Récord guardado por modo |
| `assets/render/evolution-gate.mjs` | Arcos de evolución |
| `assets/render/transition-view.mjs` | Composición de los catorce cruces |
| `assets/input.mjs` | Botones, teclado y gestos |
| `assets/gamepad.mjs` | Lectura del control |
| `assets/audio.mjs` | Sonido sintetizado con WebAudio |
| `assets/fm-band.mjs` | Banda FM de 16 bits: melodía, piano, bajo y batería |
| `assets/rave-band.mjs` | Banda techno de 32 bits |
| `assets/club-band.mjs`, `assets/club-tunes.mjs` | Banda y temas de 64, 128 y HD |
| `assets/band-kit.mjs` | Mezcla, percusión y sintetizador comunes desde 16 bits |
| `assets/music.mjs` | Melodías y voces de Rally, Turbo, 8, 16 y 32 bits |
| `assets/i18n.mjs` | Textos ES / EN / PT-BR / JA / KO / ZH |
| `assets/telemetry.mjs` | Registro de eventos y métricas |
| `assets/feedback.mjs` | Modal de opinión anónima |
| `scripts/verify.mjs` | Suite de verificación |
| `scripts/build_icons.py` | Genera los íconos PWA |
| `sw.js`, `manifest.webmanifest` | Soporte PWA (caché `classic-racing-*`) |

## Datos locales

Claves de `localStorage`: `classicRacingLang`, `classicRacingBest` (récord de Clásico), `classicRacingBestEraRun` (récord de Era Run), `classicRacingMode`, `classicRacingCamera`, `classicRacingMute`. Los récords son propios de este juego.
