# Classic Racing (`v0.4.0`)

Juego web de carreras que muestra la evolución de los videojuegos de carreras cruzando un arco de evolución en plena carrera. Cubre **LCD (1981) → 8 bits (1985) → 16 bits (1991) → 32 bits (1993)**.

- Identificador: `classic-racing`
- Versión visible: `v0.4.0`
- Canvas lógico: `440 × 320`

## Cómo se juega

- Esquiva rivales en tres carriles durante la era **LCD**.
- En **8 bits** la conducción es continua, con curvas que empujan el auto hacia afuera. El pasto frena y no suma adelantamientos; chocar el cartel lateral cuesta una vida.
- Al llegar a **8 adelantamientos** aparece el arco `LCD → 8 BIT · X/8` y se inicia el cambio de era sin detener la carrera (cruce seguro, sin obstáculos).
- La era **8 bits** agrega colores, música de onda cuadrada, motor y monedas opcionales (+2 puntos cada una).
- Al llegar a **24 adelantamientos** llega el arco `8 BIT → 16 BIT`: costa con colinas, cuatro carriles, franjas de aceleración opcionales (+3 puntos) y música FM.
- Al llegar a **48 adelantamientos** llega el arco `16 BIT → 32 BIT`: circuito poligonal con ciudad, túnel, viaducto y acantilado, y música techno. Mantener el giro hacia adentro en una curva rápida inicia un **derrape** (+1 punto cada 0,4 s, hasta 6 por curva).
- La carrera se gana al alcanzar **80 adelantamientos**. Tienes **3 vidas**.

### Controles

- Dos botones grandes en pantalla (`◄` / `►`, ≥ 64 px de alto).
- Teclado: `←` / `A` y `→` / `D` para mover, `Espacio` / `Enter` para iniciar, `P` / `Escape` para pausar.
- Gesto táctil sobre la pantalla: toque a izquierda/derecha o deslizamiento lateral.
- En 8, 16 y 32 bits, mantener presionado un botón, una tecla o una mitad de la pantalla gira de forma continua.
- Botones auxiliares: sonido, pausa/reinicio, opinión anónima, instalar app y selector de idioma (ES / EN / PT-BR / JA).
- Con `prefers-reduced-motion` la transición dura 400 ms y no usa destellos.

## Ejecutar y verificar

```powershell
node scripts/verify.mjs
```

Comprueba sintaxis, manifiesto PWA, service worker, textos en los cuatro idiomas, arcos tras el 8.º, 24.º y 48.º adelantamiento, meta a 80, cruce sin choques conservando vidas/puntaje/carril, pausa y reinicio durante el cruce, 300 simulaciones sin input que nunca ganan y, en 8 bits, duración de 35–45 s, derrota sin input, pasto sin adelantamientos, consistencia a 30/60/120 Hz y cruce sin salto del auto; en 16 bits, duración, franjas, segundo cruce, lomas, movimiento reducido y presupuesto de dibujo; en 32 bits, derrape, tercer cruce, imagen del circuito y marcadores.

Para probar en local sirve la carpeta como sitio estático (por ejemplo `python -m http.server 8080`) y abre `http://localhost:8080`.

## Estructura

| Archivo | Rol |
| --- | --- |
| `index.html` | Carcasa, estilos y controles |
| `assets/main.mjs` | Cableado general, bucle y composición de la transición |
| `assets/engine.mjs` | Núcleo puro del juego (sin DOM) |
| `assets/eras.mjs` | Reglas de cada era y dificultad |
| `assets/transition.mjs` | Tiempos y geometría del arco y barrido |
| `assets/track.mjs` | Circuito por distancia y curvatura |
| `assets/road-sim.mjs` | Simulación continua de la era 8 bits (sin DOM) |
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
| `assets/render/evolution-gate.mjs` | Arcos 8 → 16 y 16 → 32 bits |
| `assets/render/transition-view.mjs` | Composición de los tres cruces |
| `assets/input.mjs` | Botones, teclado y gestos |
| `assets/audio.mjs` | Sonido sintetizado con WebAudio |
| `assets/fm-band.mjs` | Banda FM de 16 bits: melodía, piano, bajo y batería |
| `assets/rave-band.mjs` | Banda techno de 32 bits |
| `assets/band-kit.mjs` | Mezcla y percusión comunes a 16 y 32 bits |
| `assets/music.mjs` | Melodías y voces de 8, 16 y 32 bits |
| `assets/i18n.mjs` | Textos ES / EN / PT-BR / JA |
| `assets/telemetry.mjs` | Registro de eventos y métricas |
| `assets/feedback.mjs` | Modal de opinión anónima |
| `scripts/verify.mjs` | Suite de verificación |
| `scripts/build_icons.py` | Genera los íconos PWA |
| `sw.js`, `manifest.webmanifest` | Soporte PWA (caché `classic-racing-*`) |

## Datos locales

Claves de `localStorage`: `classicRacingLang`, `classicRacingBest`, `classicRacingMute`. Los récords son propios de este juego.
