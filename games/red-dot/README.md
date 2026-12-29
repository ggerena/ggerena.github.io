# Red Dot · Caza el punto rojo

Juego web para celular y computador. No manejas al gato: mueves un **punto láser rojo** y el gato lo persigue por las repisas del living. El gato salta poco, así que hay que guiarlo repisa por repisa hasta la galleta dorada. Si apuntas demasiado lejos o dejas el láser quieto, el gato se aburre y bajan tus **Puntos Humanos**.

Está en español, inglés, portugués y japonés (menú de idioma `ES` / `EN` / `PT` / `JA` arriba a la derecha en la portada; si no, sigue el idioma del navegador). Usa Canvas 2D en pixel-art y sonido WebAudio sintetizado. No tiene motor, CDN ni paso de compilación.

## Probar

```bash
python -m http.server 8080 --bind localhost
```

Abrir <http://localhost:8080/>. Todas las rutas son relativas: sirve publicar la carpeta tal cual en `ggerena.cl/games/red-dot/`.

## Controles

| Acción | Celular | Computador |
| --- | --- | --- |
| Mover el láser | Tocar y arrastrar (el punto queda un pulgar más arriba del dedo, unido por un rayo tenue) | Mover el mouse sobre el juego, o flechas / `WASD` |
| Apagar el láser | Levantar el dedo | Sacar el mouse del juego, `Espacio` o clic derecho |
| Pausa y silencio | Botones de arriba | `P` o `Esc`, y `M` |

## Reglas

- **Puntos Humanos (0–100, parte en 80):** bajan si el láser está fuera del alcance del gato (`?` y luego `💢`), si queda quieto más de 2,5 s o apagado más de 1 s (`💤` y luego `💢`). En 0 se acaba la partida. En el nivel 1 el aburrimiento empieza a contar recién cuando el jugador mueve el láser por primera vez (5 px); antes no se gana ni se pierde nada.
- **Alcance:** el gato solo sube una repisa por salto (hasta 44 px de alto y 44 px de distancia; 64 px de alto si salta desde un cojín). Apuntar hasta 10 px bajo el borde de una repisa cuenta como apuntarle. Las repisas a las que puede saltar tienen un punteado tenue; la que apunta el láser se destaca con línea clara y patitas si el gato alcanza, o con un borde rojo punteado si no.
- **El amague:** si dejas el láser quieto ~0,45 s sobre una repisa que el gato no alcanza desde donde está pero sí con impulso (hasta 24 px más lejos, misma altura), el gato se agacha, mueve el trasero para tomar impulso, avisa con un borde ámbar punteado y un sonido sutil, y lanza un salto más largo. Esperar quieto durante la carga no gasta Puntos Humanos; si mueves o apagas el láser, cancela sin saltar. Constante `AMAGUE` en `assets/rules.mjs`.
- **Señal de salto:** en el nivel 1, hasta pisar la primera repisa, mover el láser ilumina cerca de 1 s un lugar alcanzable y las orejas del gato apuntan ahí. En los niveles de espejo y persiana la misma señal sale en el reflejo o junto al ojo, y se apaga con la memoria de 1,8 s.
- **Huella del reintento:** al reintentar tras perder, una patita lila marca el destino del último salto fallido hasta el primer salto (o 2,5 s de láser).
- **Cajas de cartón:** al pisarlas tiemblan 1,8 s y se caen; vuelven 2,5 s después. Si el gato seguía encima, cae a la repisa de abajo.
- **Puntaje y combos:** cazar el punto, pisar una repisa nueva, botar adornos (taza, maceta, libros, florero, despertador, ovillo, portarretrato y botellita) y comer galletas suman puntaje con combo `x2`…`x5` y recuperan Puntos Humanos.
- **¡Caos total!:** botar todos los adornos de un nivel (si tiene 3 o más) da `+400`.
- **¡Sigilo perfecto!:** completar un nivel con adornos sin botar ni romper ninguno da `+400`.
- **🐾 Tres huellitas por nivel:** superar el nivel, botar todos los adornos (caos) y no botar ninguno (sigilo). Caos y sigilo se ganan en partidas distintas y quedan guardadas al superar el nivel.
- **🐟 Pescaditos dorados:** hay uno por nivel en una repisa opcional o arriesgada. Lo atrapa el gato (no el láser) y solo se guarda si ganas el nivel; cada nivel cuenta una vez. Si el gato pasa cerca se tienta: levanta las orejas, aparece un `!` rosa y, si no está persiguiendo el láser, camina hacia él. No da puntos ni bloquea la campaña.

## Premios por capítulo

| Pescaditos del capítulo | Premio |
| --- | --- |
| 3/8 | Se abre la puerta misteriosa: nivel secreto «El sueño del gato» (almohadas flotantes y caja de cartón gigante). En el Cap. 5, en vez de puerta, cruzan estrellas fugaces por el cielo |
| 6/8 | Traje en el armario 👕: pañuelo de frutilla (Cap. 1), superhéroe con capa (Cap. 2), gorrito de dormir (Cap. 3), gato de la suerte con babero y moneda (Cap. 4), capa de estrellas (Cap. 5) |
| 8/8 | Trofeo 🏆 y láser mágico de alto contraste: turquesa con huellitas (Cap. 1), magenta con estrellitas (Cap. 2), lunar con chispas (Cap. 3), arcoíris con pescaditos (Cap. 4), cometa dorado (Cap. 5); quieto forma un corazón |

Al completar los 40 niveles queda una corona 👑 permanente en el menú.

## Avance en el menú

«Jugar» pasa a «Continuar · N» cuando hay avance. Debajo va el total `X/40` con una barra de 5 segmentos, uno por capítulo. Las pestañas muestran número e insignia, y la nota inferior dice el capítulo, los niveles superados y las huellitas (`El Tejado · 3/8 · 🐾 7/24`). El resultado repite ese avance y, al cerrar un capítulo, el botón principal lleva al siguiente por su nombre.

## Especial Neko no Hi (2/22)

Fiesta por el Día del Gato en Japón: 22 pescaditos, seis adornos para el caos total y dos alfombras de zoomies. Se juega siempre desde el botón `2/22` de la portada y también es el nivel secreto de la puerta del Capítulo 4. La caja de cartón es la meta. Durante el nivel se ve el contador `🐟 X/22`; el récord se guarda al ganar y aparece en la tarjeta y en el resultado, que ofrece «Intentar los 22» mientras falten pescaditos.

## Niveles

### Capítulo 1 · El Living

| Nivel | Novedad |
| --- | --- |
| 1 · El Living | Sofá, mesa y 5 repisas escalonadas hasta el pajarito |
| 2 · El Librero | Repisas en zigzag, adornos para combos y galleta extra en una repisa lateral |
| 3 · Operación Punto Rojo | Repisas angostas, lámpara que se mece (hay que apuntar cuando está cerca) y pajarito |
| 4 · La Cocina | Bandejas que se deslizan sobre un riel: hay que saltar cuando se acercan |
| 5 · El Ventanal | Cojines saltarines: desde un cojín el gato salta más alto |
| 6 · La Torre del Gato | Cajas de cartón frágiles que tiemblan y se caen |
| 7 · Misión Cortina | Dos lámparas que se mecen al revés, bandejas y cojines |
| 8 · Caza Final: Punto Rojo | Torre final con todas las mecánicas y el pajarito |

### Capítulo 2 · Alerta en la Casa

| Nivel | Novedad |
| --- | --- |
| 9 · La Mudanza | Dos rutas y saltos arriesgados: el gato salta adonde ve la bandeja o lámpara. Subir por la derecha hasta `b3` sin caer da +300 («¡Ruta valiente!») |
| 10 · El Piso Encerado | Repisas resbalosas y una aspiradora robot que asusta al gato en el piso |
| 11 · ¡El Perro del Living! | Mini-jefe perro que ladra y sacude las repisas bajas; bota adornos y ovillos cerca para distraerlo. Si choca con el gato en el piso, le quita 13 PH (distraído no) |
| 12 · El Pasillo | Repisas enceradas, bandejas deslizantes y una aspiradora más rápida en el piso |
| 13 · La Despensa | Torre alta combinando cojines saltarines, cajas frágiles, bandejas y repisas enceradas |
| 14 · El Ático | Vigas con lámparas que se mecen, cajas, cojines y aspiradora abajo |
| 15 · El Invernadero | Ventanales con cojines, repisas enceradas, bandejas y perro con ovillos para distraerlo |
| 16 · La Azotea | Gran final con perro, cojines, bandejas, lámparas, cajas, repisas enceradas y el pajarito |

### Capítulo 3 · Las tres de la mañana

Se desbloquea al completar el nivel 16. Guarda avance y récords y envía telemetría como los capítulos 1 y 2.

| Nivel | Novedad |
| --- | --- |
| 17 · La Caja Emboscada | El gato se agazapa en la caja y sale con un supersalto; lista a los 0,6 s, la caja se comprime y levanta las solapas |
| 18 · Taxi Aspiradora | La aspiradora robot es una plataforma móvil |
| 19 · Cama Elástica | La cama rebota y lanza alto |
| 20 · Amasando la Mantita | Amasar recupera Puntos Humanos (36 por mantita); aparece el medidor de ruido, sin castigo (cada ruido muestra «¡Shhh!» sobre el gato y hace parpadear la barra; dos ondas salen del impacto, según el ruido); primer tesoro oculto |
| 21 · Los Zoomies | Al apuntar a una repisa lejana desde la alfombra roja, el gato corre solo, llena la barra y da un salto largo; las flechas y el borde ámbar indican el destino |
| 22 · El Papel Infinito | El rollo se desenrolla y forma un camino |
| 23 · La Mosca | Distrae al gato; se espanta tocándola con el láser |
| 24 · ¡No Despiertes al Humano! | Combina todo; si el ruido llena el medidor, se pierde |

### Capítulo 4 · La casa de los reflejos

Se desbloquea al completar el nivel 24. Guarda avance y récords y envía telemetría como los demás capítulos. Tras 2 derrotas en un mismo nivel con espejo o persiana (25–28 y 32), al acercarse a la repisa tapada aparece una pista animada de hasta 9 s que muestra el rebote y cuándo levantar el dedo; se va apenas el jugador lo logra.

| Nivel | Novedad |
| --- | --- |
| 25 · Espejito, espejito | Un vidrio tapa una repisa; el espejo inclinado proyecta el punto sobre ella |
| 26 · La pared que recuerda | Las franjas fosforescentes guardan la última marca 1,8 s con el láser apagado; una persiana obliga a usarla |
| 27 · La huella de luz | El reflejo del espejo también deja una marca en las franjas |
| 28 · Cuando apagas la luz | Una persiana protege la repisa: se abre al apagar el láser con una marca reflejada |
| 29 · Silencio, Perro | Los ladridos y lo que se rompe llenan el medidor de ruido; los ovillos distraen al perro en silencio y las mantitas son refugio |
| 30 · Bandejas en movimiento | La aspiradora del piso se puede abordar (asusta de frente) y arriba hay bandejas, entre cajas y repisas enceradas |
| 31 · El pajarito se escapa | El pajarito huye dos veces a otra repisa y se atrapa a la tercera |
| 32 · Apagón | Se corta la luz: el láser es la linterna y del gato solo se ven los ojos y un halo |

### Capítulo 5 · El Tejado

Se desbloquea al completar el nivel 32 y cierra la campaña.

| Nivel | Novedad |
| --- | --- |
| 33 · A la luz de la luna | Bandeja móvil, repisas amplias y mantita |
| 34 · Tejas resbaladizas | Aspiradora abajo, dos bandejas arriba, tejas que resbalan y una caja que cede |
| 35 · Luna de espejo | El espejo inclinado es obligatorio para llegar detrás del vidrio; mantita al salir |
| 36 · Pasitos de seda | Adornos frágiles y ruido que hace perder; dos mantitas y un ovillo silencioso |
| 37 · Salto entre tejados | Carrera por la alfombra ancha, bandeja móvil y cojín para recuperarse |
| 38 · ¿Dónde está el pajarito? | A oscuras con el láser de linterna; el pajarito escapa una vez |
| 39 · El último reflejo | Espejo, franja, persiana y láser apagado; mantita y última bandeja |
| 40 · La noche de los gatos | Final en tres actos: el pajarito coronado escapa dos veces y a la tercera se queda |

### Cajas secretas de ratones

En los niveles 6, 13, 16 y 30 hay una caja turquesa. Si el gato se queda 0,4 s encima sin irse a otra repisa, se hunde en ella y empieza el minijuego; tocar la caja o Enter la abre al instante. Se usa una vez por partida.

### Detalles vivos

Son decorativos: no dan puntos ni cambian colisiones, dificultad o ruido. Con movimiento reducido suenan, pero casi no se animan.

- **Living (1):** al rozar el cuadro, suena «toc» y queda torcido.
- **Cocina (4):** al pasar el láser por los utensilios colgados, oscilan y cada color da una nota (do, mi, sol).
- **Cortinas (7):** al saltar junto al borde, los pliegues se abren y vuelven.
- **Invernadero (15 y 31):** al rozar las plantas, se sacuden en cadena y cae un pétalo.
- **Papel (22 y 23):** al completarse el camino, el tubo vacío salta, gira y desaparece.

### Aspiradora glotona

En los niveles con aspiradora (10, 12, 14, 18, 24, 30 y 34), los adornos que caen cerca se aspiran: hasta 3 cargas, visibles en 3 luces y en el tamaño. Si el gato cae encima con cargas, la aspiradora estornuda y lo lanza (52, 80 o 112 px; el láser lo guía en el aire), da 100 puntos por carga y se vacía. Sin cargas solo lo lleva. En el nivel 24, el único con aspiradora y medidor de ruido, su zumbido reduce 60 % el ruido de lo que se rompe a menos de 46 px. Reglas en `assets/vacuum.mjs`.

## Modo desarrollador

Solo funciona en local (`localhost`, `127.0.0.1` o `file:`) y nunca en el paquete de portales. `?unlock=1` abre todos los niveles y 7 toques en la versión abren el menú de desarrollador. Usa un guardado aparte (`redDot:dev:v1`) hasta recargar la página, así que no toca el avance normal (`redDot:v1`).

## Archivos

| Archivo | Rol |
| --- | --- |
| `assets/levels.mjs`, `assets/world.mjs` | Datos de niveles y reglas del gato, sin DOM (se simulan en Node) |
| `assets/night-levels.mjs`, `assets/night.mjs`, `assets/night-art.mjs` | Capítulo 3: datos, mecánicas (sin DOM) y dibujo |
| `assets/shapes.mjs`, `assets/animals.mjs` | Motor de formas y paleta compartidos con el gato; pájaro, perro y ratones |
| `assets/vacuum.mjs`, `assets/vacuum-art.mjs` | Aspiradora glotona y zumbido nocturno: reglas (sin DOM) y dibujo |
| `assets/loot-art.mjs` | Tesoros ocultos en mantas: bulto con hebra dorada y ovillo (las reglas están en `assets/night.mjs`) |
| `assets/mirror-levels.mjs`, `assets/finale-levels.mjs`, `assets/mirror.mjs`, `assets/mirror-art.mjs`, `assets/dark-art.mjs` | Capítulo 4: datos de 25–28 y 29–32, mecánicas (sin DOM) y dibujo |
| `assets/roof-levels.mjs`, `assets/roof-art.mjs`, `assets/celebrate.mjs` | Capítulo 5: datos, fondo procedural con luna y estrellas fugaces, y celebración final |
| `assets/progress.mjs` | Avance: barra de capítulos, huellitas y totales |
| `assets/fish.mjs`, `assets/rewards.mjs`, `assets/dream-levels.mjs` | Pescaditos, premios por capítulo y niveles secretos (sin DOM) |
| `assets/fish-art.mjs`, `assets/laser-art.mjs`, `assets/outfit.mjs`, `assets/dream-art.mjs`, `assets/extras.mjs` | Dibujo del pescadito, láser mágico, trajes, sueños, y fila de premios y armario del menú |
| `assets/living-world.mjs` | Detalles vivos del decorado (cuadro, utensilios, cortinas, plantas y tubo de papel): solo dibujo y sonido, sin tocar reglas ni medidor de ruido |
| `assets/hop-cue.mjs`, `assets/hop-art.mjs` | Señal de salto y huella del reintento: lógica (sin DOM) y dibujo |
| `assets/scene.mjs`, `assets/pixel.mjs` | Dibujo pixel-art del living, gato, láser e interfaz |
| `assets/share-card.mjs` | Logo e imagen para compartir |
| `assets/intro.mjs` | Historieta 4-koma sin texto |
| `assets/save.mjs` | Carga y limpieza del avance guardado |
| `assets/game.mjs` | Pantallas, entrada, HUD, telemetría y feedback |
| `assets/coach.mjs`, `assets/medals.mjs` | Cartel del nivel y ayuda inicial; huellitas por nivel |
| `assets/sound.mjs` | Efectos y música WebAudio (con variante nocturna para el Cap. 3 y los sueños) |
| `assets/i18n.mjs` | Textos ES / EN / PT / JA |
| `assets/telemetry.mjs`, `assets/feedback.mjs` | Kit común de los juegos de ggerena.cl |
| `scripts/verify.mjs` | Sintaxis, caché offline, PNG y simulaciones de balance |
| `scripts/verify-night.mjs`, `scripts/verify-mirror.mjs`, `scripts/verify-finale.mjs`, `scripts/verify-roof.mjs`, `scripts/verify-fish.mjs`, `scripts/verify-isolation.mjs`, `scripts/verify-vacuum.mjs`, `scripts/verify-paths.mjs`, `scripts/verify-secret.mjs`, `scripts/verify-loot.mjs`, `scripts/verify-amague.mjs` | Tesoros en mantas, premios de caminos dobles, aspiradora glotona, Capítulo 3, Capítulo 4 (25-28 y 29-32 con Neko no Hi y textos), Capítulo 5, pescaditos y niveles secretos, y recorrido del menú con guardado y telemetría, y el amague (los llama `verify.mjs`) |
| `scripts/build_icons.py` | Genera `icon-192.png` e `icon-512.png` (Pillow) |

## Verificar

```bash
node scripts/verify.mjs 40
```

Revisa `node --check`, que `sw.js` precachee todo, el tamaño de los PNG, y simula en los 40 niveles (5 capítulos) y los 4 niveles secretos: sin tocar nada (debe perder por aburrimiento), láser quieto, láser muy lejos (debe perder por lejanía), un buen jugador, un jugador torpe que espera las repisas móviles y uno muy torpe que no espera. También comprueba que cada mecánica se use, que botar todos los adornos dé `¡CAOS TOTAL!` una sola vez y que la curva de dificultad del jugador muy torpe suba entre los capítulos y tramos.

## Licencias

Fuentes Jersey 10 y DotGothic16 bajo SIL Open Font License (`assets/*-OFL.txt`). Arte, código y sonido: © Gery Gerena — <https://ggerena.cl>.
