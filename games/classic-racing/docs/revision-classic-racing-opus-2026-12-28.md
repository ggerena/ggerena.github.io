# Classic Racing v0.8.5 · Segunda revisión y plan consolidado

28-12-2026 · Revisión: Opus 5.6, sobre la [auditoría de Astra 6.3](auditoria-classic-racing-astra-2026-12-28.md) · solo lectura del juego.

**Veredicto: ajustar y volver a medir.** Los dos P0 de Astra son reales. Faltaban cuatro problemas de igual o mayor peso: el empaquetador de portales falla, el celular horizontal deja los controles fuera de la pantalla, la primera pulsación no gira y el hueco seguro también existe en Mónaco y Rally.

## Cómo se comprobó

- Lectura del código en `C:\Users\gery_\Code\mine\classic-racing`. Las rutas cortas parten de `assets/`.
- Ejecuciones sobre una copia temporal: `verify.mjs` (3.020 controles, OK), simulaciones con semillas y Chrome oculto con la telemetría bloqueada. En la copia del navegador se expuso el objeto del juego para saltar entre eras.
- **NO PROBADO:** teléfono real, Safari, sonido en parlantes, personas jugando, recepción actual de telemetría y opiniones en D1, y portales en vivo.

## 1. Hallazgos P0 y P1 de Astra

| Hallazgo | Resultado | Evidencia propia |
|---|---|---|
| P0.1 Hueco seguro en CRT | **Confirmado y ampliado** | `road-cfgs.mjs:38,41` y `road-sim.mjs:220`. Con carriles a 0,667 y choque bajo 0,32 queda libre de 0,320 a 0,347. Pasa en 100 de 100 semillas, a ambos lados, en **CRT, Mónaco y Rally** (detalle en la sección 2). |
| P0.2 Posición inventada en Era Run | **Confirmado** | `render/apex-hud.mjs:146` calcula `total − done + 1`, y `eras.mjs:74-79` entrega segundos. Captura propia: «10/15 s» junto a «POSICIÓN 6». Afecta a 32 bits y Óvalo. |
| P1.1 Trazada limpia frente a derrape | **Diagnóstico confirmado; la mejora es una hipótesis** | `road-sim.mjs:126-155`: solo se premia derrapar. No es un error, así que lo bajo a P2. |
| P1.2 Mantener frente a tocar, y arrastre | **Confirmado, pero incompleto** | `input.mjs:97-101` fija el lado al apoyar el dedo y `:113` ignora el movimiento en carretera. `i18n.mjs` dice «Toca ◄ ►». Hay un error más grave en el inicio: ver N3. |
| P1.3 Causa del choque y aviso del puente | **Confirmado** | `road-sim.mjs:273,338` y `road-hazards.mjs:68` informan la causa; `engine.mjs:426` la descarta. `main.mjs:113-161` no tiene sonido para puente ni muro. |
| P1.3 Velocidades y cadencia LCD | **Confirmado** | `engine.mjs:452` usa la velocidad del catálogo y `road-sim.mjs:332` la real. En LCD Clásico solo se juega a 600 y 588 ms. |

**Matices**

- **ZIP detenido en 0.8.2:** Astra pidió no reutilizarlo. La causa es que hoy no se puede generar uno nuevo (N1).
- **Tope de derrape:** no encontré indicios de abuso. La curva más larga del Óvalo mide 280 m, unos 3 s, y el tope de seis pagos exige 2,4 s más la entrada. No se probó de forma exhaustiva.
- **Rendimiento:** no hay motivo para optimizar antes de medir en un teléfono. Con el procesador limitado a un cuarto en este PC, la mediana por era fue de 5,2 a 12,0 ms. No equivale a un celular real.

## 2. Lo que se le pasó a Astra

### Bloqueos y errores

| # | Hallazgo | Evidencia | Efecto |
|---|---|---|---|
| **N1 · P0** | **El empaquetador de portales está roto en 0.8.5** | `scripts/pack_portal.py:62-70` busca la línea antigua del service worker. `main.mjs:487` ahora llama a `registerSwWithUpdate()`. Ejecutado en la copia: «no se encontró el registro del service worker», salida 1. | No se puede generar el ZIP. También impide `--web-dir`, porque el portal se arma primero. `publicar_juego.ps1:217-218` se detiene ante ese error. `verify.mjs` no prueba el empaquetado. |
| **N2 · P0** | **Celular horizontal injugable con los botones** | `index.html` solo adapta el diseño vertical y usa `overflow:hidden`; `manifest.webmanifest` permite cualquier orientación. En 844×390 los botones ◄ ► quedan entre 553 y 621 px, e INICIO entre 498 y 525. | Los controles, INICIO y **el propio auto** quedan bajo el borde, sin desplazamiento. En 1024×600 los botones salen cortados (555 a 639), lo que también puede afectar a un iframe bajo. |
| **N3 · P1** | **La primera pulsación inicia la carrera, pero no gira** | `input.mjs:162-163` y `:92-93` registran la dirección y luego inician. `engine.mjs:345` reinicia el estado con `held: 0` (`:230`). En Chrome, mantener → 0,7 s desde el título deja x = 0. La segunda pulsación sí gira. | Es el primer gesto del jugador nuevo, y la pantalla lo invita con «TOCA ◄ ► O INICIO». Parece que el control no responde. |
| **N4 · P1** | **Sin repositorio Git en la carpeta del juego** | No existe `.git` en la carpeta ni en sus carpetas superiores. El código publicado en `ggerena.github.io` coincide con el local, pero no incluye `scripts/` ni las pruebas. | Incumple el punto 6 del estándar e impide `km score diff`. Si existe un respaldo remoto: NO PROBADO. |
| **N5 · P1** | **`ggerena.cl` recibe los módulos sueltos** | La copia del sitio carga `./assets/main.mjs` y no tiene `app.js`. Son 69 módulos y cerca de 71 peticiones por carga. | No aprovecha el paquete único que `--web-dir` ya prevé. Depende de N1. El tiempo real en red móvil está NO PROBADO. |

### Física, movimiento y ritmo

| # | Hallazgo | Evidencia | Efecto |
|---|---|---|---|
| **N6 · P0** | **Mónaco y Rally también se pasan sin jugar** | Un giro de 13 cuadros (x = ±0,344) supera Mónaco y uno de 11 cuadros (x = ±0,321) supera Rally: 100 de 100 en cada lado, a 60 Hz. El puente exige pasar de 0,38 (`road-hazards.mjs:4,67`), así que tampoco alcanza. | Tres de las cuatro primeras eras tienen el mismo atajo. En Turbo la posición 0,335 también resistió 100 de 100, pero con corrección activa por las curvas. |
| **N7 · P1** | **Evolucionar frena el auto** | `road-sim.mjs:47-57` reinicia el tiempo y con él el crucero (`:82-85`). Medido: Turbo → 8 bits, **190 → 109 km/h**; Antigrav → 64 bits, 360 → 264; 128 → Calle, 320 → 286; Calle → HD, 325 → 291. | El arco promete un salto y el jugador siente una pérdida. Astra comparó cruceros (190 y 180), no esta caída. |
| **N8 · P2** | **Noche se sobrevive desde el pasto** | `road-sim.mjs:107-110,300`: en el pasto los rivales se alejan. Sostener x entre 0,95 y 1,05 dio 40 de 40; en el centro, 78 %. Requiere corregir en las curvas. | Como la meta es durar 14 s, salirse conviene más que conducir. |
| **N9 · P2** | **Margen de choque muy amplio en 8 bits** | El choque exige menos de 0,32 × 220 = 70 px entre centros, y el auto mide 108 px (`eight-bit-cars.mjs:3-5`, a escala 1). | Los autos pueden superponerse unos 38 px sin chocar. Ser generoso está bien, pero aquí puede verse como atravesar al rival. Validar con jugadores. |
| **N10 · P2** | **La pausa infla la duración registrada** | `telemetry.mjs:133-135` mide desde el inicio sin descontar pausas; `main.mjs:108` la envía. | `duration_s` no sirve para balance si hubo pausas. |

### Fidelidad de las 15 eras (capturas propias)

| Era | Lectura |
|---|---|
| 1974 CRT · 1979 Mónaco | Muy reconocibles. El problema es el hueco, no la imagen. |
| 1976 Noche | Buena atmósfera. Los rivales añadidos muestran luces blancas y podrían parecer autos de frente. |
| 1980 Rally | La imagen funciona, pero falta el radar, que es la seña de *Rally-X*. |
| 1981 LCD | De las más logradas: segmentos apagados, carcasa y cambio a pasos. |
| 1981 Turbo | **Los rivales usan el mismo monoplaza de la era 8 bits**, distinto del auto del jugador. Adelanta el arte de 1985 y resta sorpresa al salto. |
| 1985 8 bits · 1991 16 bits | Referencias claras. La costa con convertible es de las mejores imágenes del juego. |
| 1993 32 bits · 1994 Óvalo | Muy fieles en gradas, placas y polígonos. La posición falla solo por tiempo. |
| 1995 Antigrav | Visual excelente y aviso de muro claro. Conserva el manejo de un auto y el muro no suena. |
| 1997 64 bits · 2001 128 bits | Buen cambio visual, manejo casi igual. En 128 bits el puntaje se confunde con las ventanas del fondo. |
| 2003 Calle | Imagen, tablero y nitro cuentan la misma idea. |
| 2025 HD | Buen cierre visual. El avance es blanco y fino y se pierde sobre el aerogenerador y el cielo claro. No aporta una decisión propia. |

### Estándar mínimo

| Punto | Estado |
|---|---|
| Versión visible y opinión | Conectadas: `index.html`, `main.mjs:388-391` y cierre a los 2 s en `feedback.mjs`. |
| Telemetría | Dirección configurada en `telemetry.mjs:4`. Recepción actual: NO PROBADO. |
| Empaquetado para portales | **No cumple** (N1). |
| Enlace oculto en portal | **No cumple en el código:** `mountFeedback` recibe `home = true` por defecto (`feedback.mjs:434`), `main.mjs:76-87` no lo cambia y el empaquetador tampoco. |
| Carga rápida en `ggerena.cl` | Mejorable (N5). |
| Repositorio de respaldo | **No cumple en local** (N4). |

## 3. Plan consolidado final

### P0 · Antes de cualquier otra mejora

| Orden | Cambio | Prueba de aceptación |
|---|---|---|
| 1 | Crear el respaldo Git del juego (N4). Requiere el OK de Gery. | Rama principal en `origin`, con `scripts/` y pruebas. |
| 2 | Reparar `pack_portal.py`, ocultar el enlace externo en portal y sumar el empaquetado a `verify.mjs` (N1). | ZIP 0.8.x creado, sin `.mjs`, sin service worker y sin errores al abrirlo. |
| 3 | Cerrar el hueco en las tres eras con `CAR_HIT: 0.34` en `TOPDOWN_CFG` (P0.1 y N6). | **Ya ensayado en la copia:** el atajo baja de 100 % a 0 % en las tres eras y `verify.mjs` sigue en OK. Falta revisar el contacto visual y repetir a 30 y 120 Hz. |
| 4 | Diseño horizontal: pantalla al centro y un botón a cada lado (N2). | Auto, INICIO y ambos botones visibles en 844×390, 667×375 y 1024×600. |
| 5 | En Era Run, mostrar pases reales en vez de posición (P0.2). | Con cero pases, el contador sigue en cero a los 0, 5 y 14 s. |

### P1 · Mismo ciclo, después de los P0

| Orden | Cambio | Prueba de aceptación |
|---|---|---|
| 1 | Conservar la dirección al iniciar con una flecha (N3). | Mantener ► desde el título mueve el auto sin volver a pulsar, con teclado, botón y control. |
| 2 | Entrar a cada era sin perder velocidad de golpe (N7). Partir el crucero en el mayor valor entre el inicial y la velocidad de llegada, con tope en el crucero de la era. | Turbo → 8 bits no baja de 170 km/h. La era 8 bits sigue entre 35 y 48 s. |
| 3 | Cambiar «Toca» por «Mantén» en carretera, con texto propio en LCD. Probar la inversión por arrastre con zona neutra. | Tres personas giran y corrigen sin ayuda. |
| 4 | Conservar la causa del choque y dar sonido a puente y muro. | Cada causa llega a la telemetría y el aviso se entiende sin mirar el texto. |
| 5 | Publicar en `ggerena.cl` con el paquete único (N5). | Un archivo JS en vez de 69 y funcionamiento sin conexión comprobado. |

### P2 · Un experimento por vez

1. **Turbo:** rivales propios de 1981.
2. **Tableros de 128 bits y HD:** sombra o placa suave tras el avance y el puntaje.
3. **Noche:** que el tiempo no avance en el pasto, o que avance más lento.
4. **32 bits:** premio por trazada limpia, la mejora estrella de Astra.
5. **Rally:** radar pequeño con las dos banderas siguientes.
6. **Antigrav:** leve inercia al soltar. **HD:** una decisión propia.
7. **Medición:** descontar pausas de `duration_s` y revisar el margen de choque en 8 bits con jugadores.

**Conservar:** los dos botones, los arcos sin choques, el cambio a pasos en LCD, la música por era y el nitro de Calle.

**Resumen ejecutivo**
Los P0 de Astra son correctos, pero el hueco afecta a tres eras y faltaban el empaquetado roto, el modo horizontal y la primera pulsación.
Primero respaldo, empaquetado y los tres arreglos de juego; después ritmo y controles; las ideas nuevas quedan para el final.
