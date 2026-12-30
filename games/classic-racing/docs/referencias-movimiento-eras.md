# Classic Racing · Referencias de movimiento, imagen y sonido

30 de diciembre de 2026 · **v0.8.16** · Base de revisión `eb67dfd`. La secuencia se lee de [CHAIN y ERA_ORDER](../assets/eras.mjs), no de todas las claves de ERAS, que incluyen material archivado. La carpeta vigente es `assets/`. Esta guía reemplaza las mediciones de v0.8.5 y las metas de [v0.8.14](niveles-y-referencias.md).

**Clásico** recorre 15 niveles y 14 cruces. Suma 282 adelantamientos y 10 banderas para llegar a 292. Noche se supera por tiempo. **Era Run** asigna 15 s por etapa, incluso en Noche y Rally. Las cifras de cada ficha corresponden a Clásico. Los kilómetros por hora y tiempos de reacción locales son parámetros de diseño, no medidas de las máquinas.

## Cómo usar las fichas

- **Original** identifica una versión concreta. La paleta describe los colores que dominan la imagen. El gabinete corresponde a una variante de referencia. En consolas domésticas el televisor y el mando reemplazan al mueble. Un CRT puede mostrar una trama de líneas o trazos vectoriales. Ninguno de estos quince referentes exige un monitor vectorial. Los postes de Noche son gráficos de trama.
- **Mando** traduce el gesto a los [controles táctiles y teclado](../assets/input.mjs), [mando](../assets/gamepad.mjs) y [rumbo absoluto](../assets/stick.mjs). Salvo 04 y 05, mantener un lado en pantalla, ←/→ o A/D, cruceta o palanca izquierda dirige continuamente. Soltar deja de ordenar giro. El eje se vuelve digital al superar 0,4 y se libera bajo 0,3. Aceleración, frenado y marchas se gestionan en el juego. Desde 09 se puede cambiar de vista con C/V o botones 1–3 del mando estándar, contando desde cero.
- **v0.8.16** describe la adaptación y propone una comprobación observable. La cámara externa, la inclinación de la carrocería y el ángulo respecto de la calzada son tres movimientos distintos. Los rótulos de bits agrupan estilos. No miden el ancho de todos los procesadores ni implican emulación de una placa.
- **Sonido** distingue la referencia del arreglo local. La banda se sintetiza en el juego. Las indicaciones de mezcla son criterios de escucha. **NO PROBADO** el balance en parlantes de celular, la equivalencia cuadro a cuadro con el hardware y la respuesta física de volantes o mandos.

## Las 15 eras activas

### 01 · 1974 CRT · 8 adelantamientos

**Original.** [Speed Race, Taito](https://www.arcade-history.com/?id=19475&n=speed-race&page=detail), arcade japonés de lógica discreta. [Nishikado describe el monitor monocromo](https://shmuplations.com/nishikado/). Mueble vertical con volante bajo el vidrio, instrumentos y marcador de tiempo y puntos. Sobre negro, autos claros y marcas viales de alto contraste. La carretera baja en vista cenital. El tráfico cambia de velocidad relativa al acelerar. Un choque interrumpe la progresión y consume tiempo útil.

**Mando.** Volante para buscar huecos y pedal para regular el avance. Traducir el recorrido del aro a duración de pulsación lateral. Invertir la dirección debe mover el bloque completo sin hacer pivotar el techo. Mantener la palanca al borde tampoco debería cambiar la pose.

**Sonido.** Motor tonal y golpe como referencias de velocidad e interrupción. En el juego, pulso de tono creciente con caída al cambiar de baja a alta, sin melodía de carrera.

**v0.8.16.** Traslación continua a 0° en conducción normal. Entrada de dirección de 16 ms. Aparecen camión y aceite tras los primeros autos. Separar la pérdida de control por aceite del choque con un rival que cuesta una vida. Comprobar el primer resbalón sin contacto y luego repetir con tráfico.

### 02 · 1976 Noche · 18 segundos

**Original.** [Night Driver, Atari, gabinete vertical](https://www.arcade-history.com/?id=26054&n=night-driver-upright-model&page=detail), MOS 6502, CRT monocromo y sonido discreto. [Ejemplar de museo](https://artsandculture.google.com/asset/EwFDR4264nmaNQ?childAssetId=kQGObbSPiV1VVg). El capó físico fija el puesto de conducción. Rectángulos blancos que se separan y crecen sobre negro dibujan las orillas. Tiempo y puntos bastan para medir el recorrido. Salirse entre postes corta el ritmo y obliga a recuperar velocidad.

**Mando.** Volante, acelerador y caja de cuatro marchas. En las tres entradas modernas, pulsar hacia la abertura lejana y soltar antes de que el próximo poste alcance el capó. La curva desplaza los pares de reflectores. No se gira el tablero.

**Sonido.** El cambio de régimen y el accidente sustituyen una banda continua. La versión local simula cuatro marchas y refuerza armónicos medios para que el motor se oiga en un parlante pequeño.

**v0.8.16.** Capó fijo en los 40 px inferiores, haz y tráfico añadidos. La entrada tarda 80 ms y el retorno 33 ms. Invertir izquierda y derecha y comparar el borde del capó con la pantalla. Los pases suman puntos, pero el reloj decide el cruce.

### 03 · 1979 Mónaco · 8 adelantamientos

**Original.** [Monaco GP, Sega Japón](https://www.sega.jp/history/arcade/product/9513/), [cabina de noviembre de 1979, lógica TTL sin CPU](https://www.arcade-history.com/game/3423/). La [edición Sega/Gremlin](https://www.arcade-museum.com/Videogame/monaco-gp) figura en 1980. CRT a color, tablero con cifras luminosas de tiempo y puntuación, pasto verde, asfalto gris y bordes contrastados. El paisaje corre hacia abajo. Puente, túnel, agua y superficies resbalosas cambian el espacio disponible y el control lateral.

**Mando.** Volante, pedal y selector de marcha. Mantener el lado elegido hasta dejar libre el carril que se cierra. El botón táctil, la tecla y la cruceta deben permitir una corrección menor que un carril. El puente estrecha la vía sin rotar la cámara.

**Sonido.** Motor, accidente y sirena de ambulancia distinguen amenazas en el original, documentado en [Cash Box de 1980](https://www.worldradiohistory.com/Archive-All-Music/Cash-Box/80s/1980/CB-1980-02-02.pdf#page=41). Localmente predomina el motor sin canción continua.

**v0.8.16.** Auto vertical a 0°, dirección en 33 ms. El puente anuncia un carril cerrado con 1,6 s de anticipación. Comprobar que el tráfico deje ese carril libre y que el peligro se entienda en silencio. Un choque detiene la marcha y cuesta una vida.

### 04 · 1980 Rally · 10 banderas obligatorias

**Original.** [Rally-X, Namco, 1980](https://www.bandainamcoent.co.jp/goods/page/rights_pac_1014_goods1.html), [placa Rally-X con Z80 y sonido Namco](https://github.com/mamedev/mame/blob/master/src/mame/namco/rallyx.cpp). [Gabinete y controles de la licencia Midway](https://www.arcade-museum.com/Videogame/rally-x). CRT a color con calles azules, obstáculos, perseguidores rojos y banderas amarillas. El panel lateral combina radar, combustible y puntos. La vista cercana se desplaza en dos ejes. El mapa conserva el norte y el auto cambia de rumbo en los cruces. Chocar con roca o rival cuesta un auto. La cortina de humo consume combustible.

**Mando.** Palanca de cuatro vías y botón de humo. En el celular usar la cruceta, tocar hacia un lado del centro o deslizar en el rumbo deseado. En teclado usar ↑ → ↓ ← o W D S A y en mando la cruceta o el eje dominante de la palanca. Arriba siempre significa norte, incluso al viajar hacia la izquierda. Una orden perpendicular reserva una calle. El rumbo actual o el opuesto cancela la reserva. Mantener pulsado no encadena giros. No hay botón de humo ni gestión de combustible en esta adaptación.

**Sonido.** La música cíclica durante la conducción y las señales de recogida separan la búsqueda del ruido de motor de las tres etapas anteriores. El arreglo local usa melodía de chip y motor de onda cuadrada y triangular. Distinguir recogida y choque aun sin mirar el contador.

**v0.8.16.** [Laberinto](../assets/rally-maze.mjs) de 8 × 7 nodos con cuatro rocas y hasta tres perseguidores. Avance automático de 4,4 unidades de baldosa por segundo a velocidad de crucero, tres por calle. [Vista y radar](../assets/render/maze.mjs) tienen **orientación fija**. La cámara sigue al jugador por traslación, el radar queda anclado y solo giran los autos. El radar muestra puntos para banderas, perseguidores y jugador, sin dibujar cada calle. El auto propio aquí es celeste y blanco. Girar 90° dos veces y vigilar una bandera distante en el radar. Tras el choque deben conservarse las recogidas. No hay derrape ni premio por adelantar.

### 05 · 1981 LCD · 18 adelantamientos

**Original.** [Entex 3-D Grand Prix, 1981](https://www.electronicplastic.com/game/?company=entex&id=216), [aparato y visor](https://miniarcade.com/entex/grandprix.php). Portátil con figuras fijas de cristal líquido en perspectiva, carcasa con volante e indicadores segmentados. El contraste lo produce la luz reflejada. [Mattel Auto Race, 1976](https://www.electronicplastic.com/game/?id=349) aporta las tres columnas y el selector con puntos LED rojos. [Bandai Race Time, 1980](https://electronicplastic.com/game/?company=&filter=vfd&id=112&search=size%3AL&skip=10) ilustra la alternativa fluorescente VFD. Son tres tecnologías distintas.

**Mando.** Entex usa volante, acelerador y freno. La adaptación toma la elección discreta de columna de Mattel. Cada toque, pulsación o nuevo impulso de cruceta selecciona el carril contiguo. Soltar y volver a presionar para el segundo salto. Sin posición intermedia, inclinación, deriva ni giro de pista.

**Sonido.** Pulsos cortos de tipo piezoeléctrico para paso, acierto y choque. Evitar una capa continua de motor que esconda el ritmo de actualización. La secuencia exacta del circuito Entex queda **NO PROBADO**.

**v0.8.16.** Tres columnas, cinco filas, gris verdoso con segmentos inactivos tenues. El intervalo baja de 420 a 330 ms en pasos de 12 ms cada dos pases, con límite inferior. Observar el apagado de una figura y encendido de la siguiente sin interpolación. Coincidir con el rival en la posición de impacto cuesta una vida.

### 06 · 1981 Turbo · 12 adelantamientos

**Original.** [Turbo, Sega](https://www.arcade-museum.com/Videogame/turbo), [placa arcade Z80](https://www.gamesdatabase.org/mame-rom/turbo) con circuitos de carretera y escalado de sprites. Gabinete vertical o asiento, CRT a color e instrumentos de cifras luminosas para velocidad, tiempo y pases. Asfalto gris, franjas claras, cielo azul y túneles oscuros. Vista trasera. Los rivales crecen desde el horizonte y la carretera cambia de curvatura. Los charcos desvían y el accidente hace perder segundos para alcanzar la cuota.

**Mando.** Volante de giro libre, pedal y palanca alta/baja. En pantalla, tecla o mando, sostener para cruzar el ancho y soltar cuando se abre el hueco. El cambio de tamaño del rival anticipa el alcance. No convertir la corrección en derrape.

**Sonido.** Motor grave con canal dedicado, sirena y pasos de tráfico. En la versión local conviven motor sintetizado y música de chip. Comparar una pasada lenta y una rápida atendiendo al tono y a la duración del paso.

**v0.8.16.** [Turbo](../assets/render/turbo.mjs) conserva una trasera rígida y tráfico propio de sedán, deportivo y furgón. Identificar la silueta al pasar de ciudad a túnel y costa. Confirmar que el cambio de fondo no desplaza súbitamente las ruedas. El contacto frontal detiene y resta una vida.

### 07 · 1985 8 bits · 16 adelantamientos

**Original.** El año identifica una franja tecnológica. [Pole Position, Namco 1982, versión arcade Atari](https://www.arcade-museum.com/Videogame/pole-position) aporta la vista trasera del monoplaza, la clasificación y el sonido de revoluciones. Placa Namco Pole Position con Z80 y dos Z8002. [F1 Race, Nintendo 1984](https://www.nintendo.com/jp/famicom/software/hvc-fr/index.html) aporta el límite doméstico de Famicom, CPU Ricoh 2A03 y PPU 2C02 en NTSC. Consola roja y blanca, televisor CRT, cielo plano, pasto verde, bandas de asfalto y cifras de tiempo y velocidad sobre la imagen.

**Mando.** Del volante, pedal y selector bajo/alto de la recreativa a la cruceta y botones de aceleración y freno domésticos. En celular imitar el balancín con dos zonas. En teclado y mando alternar pulsos breves y largos. El dibujo puede cambiar de pose de golpe aunque la posición siga siendo continua.

**Sonido.** Pole Position aporta aviso de salida, cambios de régimen, neumáticos y explosión. El juego prioriza el motor continuo con cambios de marcha, sin melodía de carrera. No atribuir a Famicom la voz digitalizada de la placa.

**v0.8.16.** [Tres poses](../assets/render/eight-bit.mjs) sobre carretera proyectada por franjas. La curva desplaza el punto de fuga, el pasto reduce el rendimiento y fuera de pista no se acreditan pases. Comprobar corrección corta, curva sostenida y vuelta al centro. Al impactar se pierde una vida. No inclinar como una moto ni rotar el plano completo.

### 08 · 1991 16 bits · 26 adelantamientos

**Original.** [OutRun, Mega Drive japonesa, 9 de agosto de 1991](https://www.sega.jp/mdmini2/soft/out-run.html). Motorola 68000, Z80, VDP, FM Yamaha YM2612 y PSG. Consola negra y CRT doméstico. Descapotable rojo, costa turquesa, vegetación, reloj, velocidad y marcha. En el arcade Sega OutRun de 1986 la placa escalaba sprites y generaba carreteras. La conversión recrea profundidad con tamaños preparados y desplazamientos por líneas. Un giro tardío a alta velocidad lleva a la berma, un obstáculo puede hacer volcar y consumir el tiempo del tramo.

**Mando.** Del volante, pedales y dos marchas a cruceta y botones del mando de tres botones. En las entradas actuales, sostener hacia el interior y aflojar antes de la salida. Comparar el costado visible del auto y el viento de los pasajeros con las poses más rígidas de 07.

**Sonido.** La conversión ofrece cuatro temas seleccionables. Conservar la diferencia entre melodía FM, base rítmica, motor y chirrido al perder agarre. La música local acompaña el recorrido sin selector de radio.

**v0.8.16.** [Costa](../assets/render/sixteen-bit.mjs), colinas y cuatro carriles. Tres botellas opcionales activan al recogerlas un aumento objetivo de 45 km/h durante 1,2 s. Un choque corta la carrera y resta una vida. Distinguir el impulso longitudinal de un giro de carrocería. Ni el nitro ni la ausencia de bifurcaciones describen el arcade.

**Contraste técnico.** [F-Zero, Super Famicom, 1990](https://www.nintendo.com/en-gb/News/2017/September/Nintendo-Classic-Mini-SNES-developer-interview-Volume-2-F-ZERO-1277331.html) rota y escala el plano inferior con Mode 7 y mantiene separado el horizonte. Es una solución contemporánea distinta del VDP de Mega Drive y del escalado de Sega.

### 09 · 1993 32 bits · 32 adelantamientos

**Original.** [Ridge Racer, Namco System 22](https://www.arcade-history.com/?id=2217&n=ridge-racer&page=detail), 68020 y procesadores de geometría TMS32025. [Ficha del arcade](https://www.gamesdatabase.org/game/arcade/ridge-racer.aspx). Cabina con asiento, monitor a color, trazado tridimensional texturado, cielo saturado, túnel oscuro, cronómetro, posición, marcha y velocidad. Desde la vista de conducción, el giro del mundo respecto de la mirada y el desplazamiento hacia la salida revelan el deslizamiento. Tocar la barrera cuesta velocidad.

**Mando.** Volante, acelerador, freno y selector manual de seis marchas según cabina. Descargar y volver a aplicar potencia al entrar ayuda a soltar la zaga. En la adaptación se mantiene el lado interior con el pulgar, tecla o palanca y se corrige al salir. No hay modulación manual de pedal.

**Sonido.** Electrónica rápida de salón, motor sostenido y goma al deslizar. El inicio y fin del chirrido deben coincidir con la pérdida y recuperación de apoyo, incluso en cabina. La edición PlayStation es posterior, de 1994.

**v0.8.16.** Primeros 220 m rectos y planos. Única era con derrape puntuable. Curvatura absoluta mayor que 0,55 y mando hacia dentro superior a 0,9 durante 0,18 s. El deslizamiento progresa en 0,28 s y concede hasta seis puntos por curva, sin aumento de velocidad. Contacto lateral o pleno con rival conserva 94 % u 80 % sin gastar vida. El muro deja 65 % y resta una. Probar un toque corto y una curva larga desde ambas cámaras.

### 10 · 1994 Óvalo · 26 adelantamientos

**Original.** Daytona USA, Sega AM2, [Model 2, cabina Twin enlazable](https://segaretro.org/images/6/66/DaytonaUSA_Model2_US_DigitalManual_Twin.pdf#page=27). CRT en cada puesto, polígonos con texturas, peraltes, tribunas, césped vivo y autos de colores sólidos. Posición, vuelta, tiempo, mapa y velocidad orientan dentro del pelotón. Las vistas seleccionables cambian la distancia al auto. En curva cerrada la reducción de marcha permite deslizar, el contravolante endereza. Golpear el muro a velocidad alta puede provocar un trompo o vuelco.

**Mando.** Volante con retorno de fuerza, pedales, palanca de cuatro marchas y botones de vista. En pantalla, teclado o mando hacer correcciones pequeñas detrás de un rival y salir hacia el hueco. Reservar el botón de cámara para cambiar encuadre. La resistencia del aro se sugiere con el regreso visual al centro.

**Sonido.** [El equipo de audio describe las voces](https://theongaku.herokuapp.com/posts/lets-go-away-daytona-usa-audio-reunion). Rock, locución y motores de grupo marcan el salón. En el juego, ritmo de rock y cambio de régimen anuncian el impulso. No dar por implementadas las voces del original.

**v0.8.16.** Una vida extra al entrar, máximo tres. Seguir al mismo rival entre 14 y 30 m, con margen lateral de 0,17 durante 0,24 s, da 0,8 s de impulso. Un roce conserva 90 % sin perder vida. Un golpe fuerte o muro deja 60 %, cuesta una vida y limita el crucero por 3 s. Comparar estela y roce sin confundirlos con el derrape de 09.

### 11 · 1995 Antigravedad · 24 adelantamientos

**Original.** [WipEout, Psygnosis, PlayStation europea de 1995](https://www.bfi.org.uk/features/wipeout-psygnosis-sony-playstation). CPU compatible con R3000A, GPU y SPU de PlayStation, CD-ROM y televisor CRT. Consola y mando gris digital. Circuito elevado de polígonos texturados, paneles de color fuerte, señalética geométrica, posición, vuelta, velocidad y objeto. La nave flota, cabecea y se ladea. La inercia la lleva al exterior y rozar una pared frena con fuerza.

**Mando.** [Manual de PlayStation](https://www.videogamemanual.com/ps1/Wipeout%20%28LB%29%20%28USA%29.pdf#page=16). Cruceta, empuje, arma y dos aerofrenos independientes. En celular, teclado o mando iniciar antes el giro y soltar al apuntar a la salida. Las dos direcciones locales no ofrecen frenado independiente ni disparo.

**Sonido.** Electrónica de club, propulsión aguda y pulsos al cruzar aceleradores. Las selecciones musicales varían por territorio. En el juego el pulso de trance y el timbre de turbina deben distinguirse de la caja de cambios anterior.

**v0.8.16.** Crucero configurado en 360 km/h. Separar balanceo de la nave y horizonte para localizar el paso libre. El muro de energía se anuncia 2,9 s antes. El choque deja 48 % de velocidad y resta una vida. Probar el mismo paso con movimiento reducido y sin depender del sonido.

### 12 · 1997 64 bits · 28 adelantamientos

**Original.** [Top Gear Rally, Boss Game Studios, Nintendo 64](https://www.computinghistory.org.uk/det/31815/Top-Gear-Rally/), cartucho, CPU VR4300 y coprocesador RCP. Consola gris oscura, mando de tres empuñaduras y televisor CRT. Polígonos con texturas filtradas, tierra, vegetación y niebla que reduce la distancia visible. Velocidad, marcha y tiempo ayudan a corregir el ritmo. La suspensión responde a los desniveles y el estado del piso altera el agarre. El [manual de Gran Turismo de PlayStation](https://www.videogamemanual.com/ps1/Gran%20Turismo%20%5BReference%20Manual%5D%20%28USA%29.pdf#page=32) aporta la transferencia de peso como comparación de 1997 en otra consola.

**Mando.** [Palanca analógica, aceleración, freno y elección de vista](https://www.winternet.com/~mr_n64/reviews/n64/tgr/tgrcont.html). En N64 el recorrido de la palanca importa. El juego lo traduce a duración del toque o tecla y filtra el cambio de apoyo incluso con mando. Usar pulsos separados y luego un viraje sostenido para comprobar la diferencia.

**Sonido.** Ritmo electrónico, motor y contacto del neumático con el terreno. En la pradera local la base entrecortada deja espacio al cambio de régimen. Escuchar cuándo se recupera la velocidad al volver del pasto.

**v0.8.16.** Una vida extra con límite de tres. Crucero de 310 km/h, retraso de agarre de 50 ms. El impacto cuesta una vida, conserva 68 % y produce una oscilación de hasta 9° durante 0,55 s. Revisar que el cambio entre vistas precalculadas no duplique las ruedas. La suspensión visible no implica una simulación completa por rueda.

### 13 · 2001 128 bits · 28 adelantamientos

**Original.** [Burnout, Criterion, edición inicial de PS2](https://www.mobygames.com/game/6417/burnout/) para riesgo en tráfico y [Gran Turismo 3 A-Spec](https://www.gran-turismo.com/us/products/gt3/) para luces y materiales. PlayStation 2, Emotion Engine, Graphics Synthesizer y SPU2. Consola negra estriada, DualShock 2 y televisor de salón. En Burnout, cámara de persecución, vehículos civiles, cuenta regresiva, velocidad y barra de impulso. Pasar cerca sin tocar o deslizar en curva llena la barra. Una colisión importante interrumpe la acción con una secuencia de accidente.

**Mando.** Palanca o cruceta, acelerador, freno y activación del impulso con R1 al llenar la barra. En las tres entradas locales, acercarse al costado y sostener una línea paralela. El juego activa la recompensa por sí solo. No ofrecer un acelerador táctil ficticio.

**Sonido.** Motor, viento, tráfico lateral y choque con una pausa clara en el flujo de carrera. La adaptación usa música house y realza el paso cercano. La lluvia visual permite comprobar si el vehículo vecino sigue distinguiéndose al apagar el audio.

**v0.8.16.** Ciudad azul oscura, reflejos alargados y lluvia visible. Retardo del agarre de 90 ms y cámara de 150 ms. Dos pases cercanos sin impacto disparan 0,9 s de impulso con 30 km/h adicionales como objetivo. El choque detiene la carrera y cuesta una vida. Es la excepción entre las siete etapas con cabina.

### 14 · 2003 Calle · 26 adelantamientos

**Original.** [Need for Speed Underground, EA Black Box, manual de PS2](https://www.videogamemanual.com/PS2/Need%20for%20Speed-%20Underground%20%28USA%29.pdf#page=16). Misma PS2 y DualShock 2. Ciudad nocturna, neón frío y cálido, asfalto especular y desenfoque periférico. Tacómetro, velocidad, trazado urbano y reserva de nitro. La persecución trasera muestra el desplazamiento de la cola. En carrera interesa alinear el auto y conservar velocidad tras el giro. En derrape se puntúa el deslizamiento y tocar una pared compromete la cadena.

**Mando.** Dirección analógica o digital, acelerador, freno, freno de mano y nitro manual. En el juego, corregir con un toque, tecla o palanca antes de pasar junto al rival. El tercer pase activa el impulso sin pedir otro botón. Un roce físico tiene un resultado distinto.

**Sonido.** Hip hop, rock y electrónica, escape modificado, cambios y soplido de aceleración. El arreglo local es sincopado. Comparar el ascenso del motor y las estelas de luz en recta sin añadir giro artificial al auto.

**v0.8.16.** Una vida al entrar, máximo tres. Reflejos sin lluvia en primer plano, tres celdas, 1,6 s de nitro y objetivo de +55 km/h. El agarre responde en 30 ms y la cámara en 120 ms. Impactar deja 50 % de velocidad, resta una vida y genera una sacudida de hasta 20°. Contrastar con la detención de 13.

### 15 · 2004 Cumbre · 30 adelantamientos

**Original.** [Gran Turismo 4, Polyphony Digital, Japón, 28 de diciembre de 2004](https://www.gran-turismo.com/jp/products/gt4/). PS2 con Emotion Engine, Graphics Synthesizer y SPU2, DVD-ROM, televisor doméstico y DualShock 2. Polígonos texturados, superficies iluminadas y reflejos de carrocería. Desde atrás o cerca del suelo, referencias de frenado, pianos, instrumentos, marcha y parciales permiten repetir una curva. El [manual de GT4](https://pdfcoffee.com/gt4-manual-4-pdf-free.html) describe la línea ideal opcional en pruebas de licencia. No atribuirle un aumento automático de potencia por seguirla.

**Mando.** Cruceta o palanca izquierda, aceleración con X y freno con cuadrado en el esquema clásico, botones sensibles a presión, opción de volante y pedales. Frenar antes de entrar descarga la zaga, exigir demasiado al eje delantero abre el radio y acelerar a tiempo estabiliza la salida. Un contacto altera la trayectoria y el tiempo. En celular, teclado o mando abrirse, dirigir hacia el vértice y soltar progresivamente mediante pulsos cortos. El juego controla velocidad y marcha. La cámara de cabina propia no pretende reproducir un interior de GT4.

**Sonido.** Régimen del motor, caída de tono al engranar, rodadura y neumáticos avisan del límite de agarre. Separar música de carrera y ambiente de menús del original. En Cumbre, tema propio a 126 pulsos por minuto y motor de sierra y triángulo. El cierre debe permitir oír la recuperación al salir de curva.

**v0.8.16.** [Montaña a mediodía](../assets/render/glide-summit.mjs), pinos, boxes, tribuna, pianos rojos y blancos, velocímetro analógico, marcha sugerida y [línea pintada](../assets/render/summit-line.mjs). Sin monedas ni nitro. Crucero de 330 km/h y cámara con 100 ms de seguimiento. Roce, golpe y muro conservan respectivamente 96 %, 76 % y 62 %, con oscilaciones de 2°, 5° y 7°. Solo el roce conserva la vida.

**Prueba de trazada.** La [regla local](../assets/road-line.mjs) exige menos de 0,2 de separación lateral normalizada, 0,85 s acumulados y al menos 0,2 s en el tramo central entre el 35 % y el 65 % de la curva. Seguir en línea al salir desde el 80 % concede una vez +24 km/h durante 1,4 s. Alejarse más de 0,35 s reinicia el tiempo acumulado. Un rival que bloquea la línea hasta 24 m por delante puede suspender el cómputo hasta 0,9 s. Pasto o contacto anulan esa curva. Repetir por fuera de la guía y comprobar que se puede terminar igual con 30 pases.

## Fuera de la secuencia

- **1988 · SÚPER ESCALER / Power Drift, futura.** [Estudio local con video y fotogramas](../../../varios/docs/referencias-juegos/classic-racing-nivel-pixelcninja.md). Sega AM2, Y Board. Sprites escalados componen una pista con desniveles y horizonte que se inclina. La pista puede ocultar la salida detrás de una cresta. Su lugar cronológico sería entre 07 y 08. El enlace apunta al espacio de trabajo local y requiere la carpeta hermana `varios`.
- **2025 · HD, archivada.** `modern-hd` sigue en ARCHIVED con recursos propios. Carece de posición activa. El final de la carrera es `summit`. La pausa musical de 300 ms pertenece a HD.
- **Antecedentes mecánicos.** [Kasco Indy 500](https://www.pinrepair.com/arcade/k500.htm), [Sega Grand Prix](https://www.pinrepair.com/arcade/sgrandp.htm) y [Chicago Coin Speedway](https://pinrepair.com/arcade/cspeed.htm) muestran cómo separar pieza, carretera y tráfico mediante proyección y discos antes del CRT. Las patentes de [cinta con guía magnética](https://patents.google.com/patent/GB2030460A/en) y [tambores](https://patents.google.com/patent/US4438922A/en) documentan mecanismos, sin acreditar por sí mismas qué juguete los comercializó.

## Evidencia para la auditoría

| # | Fuente local | Qué contrastar |
|---|---|---|
| 1 | [Versión visible](../index.html), [aplicación](../assets/main.mjs), [caché](../sw.js) y [catálogo](../assets/eras.mjs) | Las tres versiones deben coincidir. Contar solo ERA_ORDER y considerar el reloj antes de interpretar la meta cero de Noche. |
| 2 | [Cenital](../assets/render/topdown.mjs), [Noche](../assets/render/night.mjs), [LCD](../assets/render/lcd.mjs) | Comparar centro, extremos y retorno. Distinguir giro de accidente, orientación de marcha y desplazamiento del paisaje. |
| 3 | [Parámetros](../assets/road-cfgs.mjs), [simulación](../assets/road-sim.mjs), [impactos](../assets/road-hits.mjs) y [carrocería](../assets/road-body.mjs) | Separar velocidad objetivo y real. Los porcentajes corresponden al instante del impacto, antes de recuperar velocidad. Un rival golpeado no acredita pase. |
| 4 | [Polígonos](../assets/render/thirty-two-bit.mjs), [vistas precalculadas](../assets/render/glide-cars.mjs), [tablero](../assets/render/glide-hud.mjs) y [cabina](../assets/render/cockpit.mjs) | De 09 a 11 comparar modelo y cámara. De 12 a 15 comprobar la mezcla de poses al cambiar de apoyo. Repetir con movimiento reducido. |
| 5 | [Síntesis y motores](../assets/audio.mjs), [melodías de chip y FM](../assets/music.mjs), [arreglos](../assets/arcade-tunes.mjs) y [bases electrónicas](../assets/club-tunes.mjs) | Escuchar aceleración, cambio, paso cercano, choque y pausa por separado. Comparar 07 sin canción con 08 y distinguir 13 de 14 sin mirar la pantalla. |

**Alcance de la verificación.** Los enlaces históricos se comprobaron mediante lectura web, fichas indexadas o respuesta del archivo correspondiente. En manuales PDF se comprobó la disponibilidad del documento, sin certificar cada página. Las pruebas de conducción descritas son criterios para la auditoría posterior. **NO PROBADO** aquí el juego publicado, las pruebas físicas con mandos ni la percepción de jugadores.
