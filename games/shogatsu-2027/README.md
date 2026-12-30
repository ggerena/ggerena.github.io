# ひつじの おしょうがつ！ (`v0.4.17`)

*El Año Nuevo de la Oveja* / *Sheep's New Year*. Microjuegos rápidos de Año Nuevo (Año de la Oveja 未) con 3 mandarinas como vidas, en japonés, español, inglés, portugués, coreano y chino.

## Comandos

| Comando | Uso |
| --- | --- |
| `npm test` | Pruebas de reglas |
| `node scripts/build.mjs` | Genera `assets/app.js` desde `src/` |
| `python scripts/pack_portal.py` | Corre el build y genera `dist/shogatsu-2027-portal-v<versión>.zip` para PLiCy e itch.io |
| `node scripts/icons.mjs` | Regenera los íconos PNG |
| `python -m http.server 8080 --bind localhost` | Sirve el juego en local |

Se publican solo `index.html`, `sw.js`, `manifest.webmanifest` y `assets/`.

El ZIP de portales lleva solo `index.html` (sin el enlace al manifiesto), `app-<versión>.js` (nombre por versión, porque PLiCy guarda cada ruta un año en caché), `style.css` y los íconos. Sin manifiesto, el juego no registra el Service Worker.

## Ronda

| Fase | Duración |
| --- | --- |
| Orden | 1,45 s |
| Acción, niveles 1 / 2 / 3 | 4,0 / 3,5 / 3,0 s |
| Acción del jefe | 8,0 s en cualquier nivel |
| Resultado | 0,55 s, con 60 ms de *hitstop* |
| SPEED UP | 1,1 s, al subir de nivel (rondas 5 y 10) |

- La baraja reparte los microjuegos desbloqueados sin repetir ni juntar dos iguales al barajar de nuevo. Cada 10.ª ronda sale el jefe, sin gastar carta.
- Tocar durante la orden adelanta la acción y nunca cuesta una vida.
- La orden tiene 3 palabras como máximo en los 6 idiomas; la pista va en una píldora oscura.
- Durante la orden, `demo.mjs` muestra el gesto sobre el objeto real antes de 0,5 s, sin tocar el estado de la ronda. En `bell` y `soba` usa la duración y el recorrido reales del nivel: imitarla gana.
- Si en `bell` se suelta fuera del dorado, durante el resultado (0,55 s) el marcador queda donde se soltó y una flecha apunta a la franja: celeste hacia la derecha si faltó, roja hacia la izquierda si se pasó. Ahí no salen las mascotas, que taparían el medidor.
- Código visual: dorado = zona o momento de acierto, rojo = peligro, línea punteada = recorrido.
- La guía animada sale solo durante la orden y la demostración inicial; en la acción se oculta para no tapar la campana ni el medidor. `game.mjs` sigue marcando `learned` con `learned.mjs`. En `mochi`, `bell` y `sheep` el gesto correcto ya gana la ronda.
- Cada ronda ganada suma 100 × nivel; el jefe da 300 puntos y 1 mandarina (máximo 3). El nivel máximo es 3; desde ahí SPEED UP no sale más, porque ya nada se acelera.
- El omikuji usa las rondas ganadas: 小吉 0–4, 中吉 5–9, 大吉 10–14, 超大吉 15 o más.
- Tras una pausa, la ronda en curso vuelve a su orden, porque retomar una acción de 3 s a medias sería injusto. El jefe conserva aciertos y fallos: pausar no borra errores ni quita golpes ya dados.
- El récord usa la clave `best-micro`: los puntajes de `v0.1` no son comparables.
- El juego avanza en pasos fijos de 16 ms con acumulador: el resto de cada frame queda para el siguiente y nunca se descarta. `kite` suaviza su velocidad con una exponencial de 90 ms independiente de los Hz, así que el resultado es el mismo a 30, 60 y 144 Hz.

## Microjuegos

| ID | Control | Se gana | Cambia por nivel |
| --- | --- | --- | --- |
| `mochi` | Tocar / Espacio | Golpear con ○ | Amagues del Oni (0, 1, 2) y ventana más corta |
| `snow` | Arrastrar / mouse / flechas | Llegar al final sin golpes | Más bolas; de a pares en el nivel 3 |
| `bell` | Mantener y soltar / Espacio | Soltar en la franja dorada | Franja más angosta; se mueve en el nivel 3 |
| `mikan` | Arrastrar | Soltar la mandarina en la cima | Más viento y bamboleo |
| `sheep` | Tocar | Tocar a la oveja sin cuernos | 3, 4 y 6 personajes; cambios más seguidos |
| `kite` | Mantener / Espacio | Acumular 0,7 / 0,9 / 1,0 s en la franja dorada | Franja de 35 / 30 / 25 % de la altura |
| `otoshidama` | Tocar | Juntar 2 / 3 / 4 sobres rojos | 0 / 1 / 2 sobres con Oni |
| `soba` | Arrastrar hacia arriba / Espacio o ↑ repetidos | Sorber 35 / 50 / 65 % del alto jugable | Más recorrido |
| `hanetsuki` | Tocar / Espacio | Devolver el volante 1 / 2 / 2 veces | Ventana de 650 / 520 / 400 ms |
| `fukuwarai` | Arrastrar | Llevar cada pieza a su silueta | 1 / 2 / 3 piezas; se imantan a 36 / 32 / 28 unidades |
| `koma` | Dibujar círculos / Espacio o flechas repetidos | Acumular el giro, en cualquier sentido | 270 / 450 / 630° |
| `daruma` | Frotar | Cubrir de tinta el ojo blanco | 45 / 60 / 75 % del ojo |
| `boss` | Tocar / Espacio | Devolver 3 de 4 bolas; al 2.º fallo pierde | Igual en todos: ventana de 650 / 550 / 450 ms según los aciertos |

- Los ID son fijos y van como `level` en `micro_win` y `micro_fail`; nunca el texto traducido.
- En `snow`, la bola se alinea con su marca antes de caer, para que la marca no engañe.
- `mikan`, `sheep`, `otoshidama`, `fukuwarai` y `daruma` requieren toque o mouse.

- En `hanetsuki` y `boss`, tocar fuera de la ventana bloquea la paleta (450 ms o hasta que pase el proyectil ya lanzado), y tocar bloqueado renueva el bloqueo: así machacar no gana. El aro se ilumina solo mientras la paleta puede acertar.
- Los aciertos parciales emiten `combo` (estrellas y tono ascendente) y el primer fallo ante el jefe, `slip`.
- En `koma` cuenta el trazo entre 35 y 155 unidades del centro. Cada trazo suma su mayor avance neto, así que levantar el dedo lo conserva y el vaivén no gana. Cada tecla suma 60°.

## Desbloqueo por fecha

| Microjuego | Se abre (hora local del navegador) |
| --- | --- |
| Los 9 primeros y el jefe | Siempre |
| `fukuwarai` | 29-12-2026 00:00 |
| `koma` | 30-12-2026 00:00 |
| `daruma` | 31-12-2026 00:00 |

- Los bloqueados salen tenues con su fecha en el menú y no entran a la baraja, que se arma al empezar cada partida.
- `?dev=1` abre todo, muestra `DEV` y permite tocar una tarjeta del menú para jugar solo ese microjuego, que se repite y sube de nivel como siempre. No guarda récord y toda su telemetría lleva `meta.dev: true`. Lo mismo se activa sin URL tocando 7 veces la versión dentro del modal de feedback, y se recuerda durante la sesión (`sessionStorage`).

## Interfaz

- La portada muestra el gesto de `mikan` sobre la pila, en bucle de 3,2 s (`cover.mjs`); con `prefers-reduced-motion` la mandarina ya está puesta. En vertical la pila va apoyada en «Jugar», así que `menuPile` depende del alto fijo del título en `style.css`.
- El menú de idiomas es una lista propia, no un `<select>` nativo, que abriría el menú del sistema y sacaría del juego.
- Compartir en el resultado usa la hoja del sistema; si falla, copia el texto con rango y puntaje; si tampoco se puede, lo muestra seleccionado.
- El menú tiene un botón discreto para compartir el juego: usa la hoja del sistema y, si no está, copia `https://ggerena.cl/games/shogatsu-2027/` (o lo muestra seleccionado si el portapapeles falla).
- `index.html` declara `og:image` y `twitter:card` con `assets/og-cover.png` (1200×630, recorte 1152×605+0+200 de la portada aprobada); `dist/cover-630x500.png` es la portada 630×500 para itch.io y PLiCy.
- «Instalar» aparece solo cuando el navegador dispara `beforeinstallprompt`.
- El aviso de nueva versión es una tarjeta washi con sello rojo, botones de 44 px y textos en los 6 idiomas; se muestra solo en menú y resultado (nunca en partida, pausa ni cierre) y, mientras está visible, oculta la píldora de feedback para no taparla.
- El modal de feedback se cierra solo 2 s después de un envío exitoso; el temporizador se cancela al abrir o cerrar el modal.
- El botón de pausa y el de sonido mantienen al menos 44 px reales tras el escalado: en pantallas bajas crecen dentro del escenario con `--round-size` en vez de encogerse con el resto del lienzo.
- Con `prefers-reduced-motion: reduce` no se generan partículas ni sacudidas, y las animaciones CSS quedan desactivadas.

## Estructura

- `game.mjs` tiene el loop y `microgames.mjs` las reglas de cada microjuego: puros, sin DOM ni reloj propio.
- `microgames-extra.mjs` suma los 4 microjuegos nuevos y el jefe; `volley.mjs`, la paleta que comparten `hanetsuki` y `boss`; `micro-core.mjs`, lo común.
- `microgames-final.mjs`, `microart-final.mjs` y `props-final.mjs` tienen `fukuwarai`, `koma` y `daruma`; `unlock.mjs`, las fechas y `?dev=1`.
- `draw.mjs`, `hud.mjs`, `microart.mjs`, `microart-extra.mjs`, `microart-bell.mjs`, `gesture.mjs`, `gesture-kit.mjs`, `cover.mjs`, `demo.mjs`, `props.mjs`, `icons.mjs`, `art.mjs` y `scenery.mjs` dibujan; `fx.mjs` maneja partículas y movimiento; `ui.mjs`, los menús; `input.mjs`, teclado y punteros; `langmenu.mjs`, `share.mjs` e `install.mjs`, lo que dice su nombre.
- Los textos están en `copy.mjs` (ja, es, en) y `copy-more.mjs` (pt, ko, zh).
