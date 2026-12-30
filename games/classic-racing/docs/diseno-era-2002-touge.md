# 14 · 2002 · Touge

**Gira hacia la cuneta y suelta al sentir el primer golpe de metal.** La rueda interior se apoya, el auto deja de abrirse y sales a la par del rival que te llevaba medio cuerpo. Si sigues doblando, te espera el guardarraíl.

Propuesta para Classic Racing v0.8.17, base `main` / `origin/main` en `1dc815a`. Solo diseño. La maniobra es opcional y propia del juego. Los parámetros sirven para un primer prototipo.

## 1. Dónde entra

La [ficha histórica de la primera entrega](https://www.sega.jp/history/arcade/product/8887/) fecha la puesta en servicio en **marzo de 2002** sobre NAOMI 2. El mes difiere de febrero en el encargo. La [tercera versión](https://www.sega.jp/history/arcade/product/8063/) corresponde a enero de 2004. El debut deja un año propio para la bajada entre lluvia urbana y neón, conserva 2004 para el circuito diurno final y separa dos formas de tomar curvas. En pantalla basta el año. El paso, los vehículos, los instrumentos y la música serán originales, sin logos, matrículas conocidas, textos de carrocería ni reproducción de una ruta real.

| # | Etapa | Meta de Clásico | Avance acumulado al entrar → salir |
|---|---|---:|---:|
| 13 | 2001 · 128 bits | 28 pases | 208 → 236 |
| 14 | **2002 · Touge** | **20 pases** | **236 → 256** |
| 15 | 2003 · Calle | 26 pases, vida al entrar hasta 3 | 256 → 282 |
| 16 | 2004 · Cumbre | 30 pases | 282 → 312 |

1. **Clásico** pasa de 15 eras y 14 cruces a 16 y 15. Los 282 adelantamientos exigidos pasan a 302. Las 10 banderas elevan la meta de 292 a **312**. Noche mantiene 18 s y sus pases solo suman puntaje. Si faltaba uno y pasan dos juntos, el arco absorbe el extra. Touge no da vida ni monedas. La mediana estimada para toda la carrera ronda 8 min 12 s, sumando unos 30 s y un cruce normal a los 459,6 s medidos en la versión actual.
2. **Era Run** pasa de 15 a 16 vueltas de 15 s, de 225 a **240 s de conducción**. Con 15 anuncios y barridos normales de 2,5 s son unos 277,5 s antes de pausas y esperas. La vuelta 14 termina por reloj, sin cuota de pases. Adelantar sigue sumando. Solo Cumbre espera el primer giro para iniciar su reloj final.
3. Mantener los identificadores de las otras eras y los récords separados por modo. El selector guarda el último identificador alcanzado. Quien ya llegó a Calle o Cumbre verá también Touge. Conservar el progreso y aceptar ese desbloqueo retroactivo evita quitarle etapas. HD permanece archivada.

## 2. Una decisión por horquilla

En la [referencia de controles y eras](referencias-movimiento-eras.md), 09 premia mantener el giro para deslizar, 13 y Calle premian pasar cerca de otro auto, y Cumbre mide cuánto sigues una trayectoria. En Touge **soltar a tiempo** transforma el borde peligroso en apoyo. Se puede demostrar en una curva vacía. Quien prefiere el centro conserva la conducción normal.

| # | Momento | Qué ve y hace el jugador | Respuesta |
|---|---|---|---|
| 1 | Entrada | Dos flechas ámbar anuncian el lado a 110 m de la boca. Aparece una canaleta de hormigón con tres ranuras claras. | Elegir entre la ruta ancha y el atajo. Si hay un auto en la boca, la canaleta se ve gris y cerrada. |
| 2 | Contacto | Girar hacia dentro hasta que la rueda pise las ranuras. Un golpe corto, la primera ranura se llena de oro y aparece «SUELTA». | La rueda ofrece resistencia durante 0,24 s. Se puede soltar de inmediato. |
| 3 | Apoyo | Soltar el lado, volver la palanca al centro o levantar el pulgar. | El auto conserva más velocidad mientras se apoya. Las dos ranuras siguientes se encienden en secuencia con el paso de la rueda. |
| 4 | Salida | Al terminar el canal, el borde se abre en diagonal y el motor sigue alto. | Recuperar dirección libre. Se puede salir antes girando hacia fuera. Mantener el giro hacia dentro tras el aviso lleva al muro si no se corrige. |

**Mando.** Los dos lados táctiles, ←/→, A/D, cruceta y eje izquierdo entregan la misma orden digital. Respetar histéresis del eje (activar sobre 0,4 y soltar bajo 0,3) y el toque mínimo de 1/30 s del motor. Leer la orden efectiva antes de la inercia del volante. C/V y botones 1–3 del mando estándar cambian la cámara sin alterar el apoyo. Aceleración, freno y marcha siguen automáticos.

### Regla para simular

1. **Geometría.** Cada horquilla mide 180 m. Usar distancia local `d` desde su inicio y un identificador que incluya la vuelta al circuito. Con el signo de la curva, calcular `u = signo × playerX`. A ambos lados, 0 es el centro y 1 el borde interior nominal. Usar una rueda virtual a `u + 0,14` y dibujar la franja entre 0,88 y 1,04. El centro del auto queda entre **0,74 y 0,90**, antes de la salida de pista en 0,97 y del muro en 1,12. Verificar esa huella contra el modelo en ambas cámaras.
2. **Boca.** Abrir entre `d = 20` y `70 m` únicamente si se cruza 0,74 desde el centro con orden hacia dentro. Evaluar el cruce entre dos posiciones consecutivas, con subpasos de hasta 1/60 s. Estar estacionado en el borde, venir desde fuera o rozar la salida del canal nunca activa. Primera oportunidad por curva, sin recargas.
3. **Contacto.** Durante los 0,24 s siguientes limitar solo el avance lateral hacia dentro a 0,45 unidades/s, incluida la inercia. El máximo añadido es 0,108. Soltar dentro del plazo descarga la velocidad lateral residual y deja la rueda apoyada donde entró, sin salto. Contravolante cancela de inmediato. Si vence el plazo con el mando apretado, desaparece la resistencia y vuelve la física normal. El muro solo cobra al tocarlo.
4. **Apoyo.** Con mando neutro, compensar el empuje hacia fuera hasta `d = 135 m`, máximo 1,2 s. Cualquier nueva dirección libera al instante y recupera el control. Un apoyo limpio de 0,16 s confirma la maniobra una vez. Mostrar «¡BUENA!» al liberarse si se confirmó. Fin natural con retorno progresivo del empuje en 0,10 s. Nunca arrastrar el auto al centro.
5. **Premio.** Reducir la pérdida automática de curva de 12 % a 4 % solo durante el apoyo, con la recuperación normal del motor. A 320 km/h y curvatura 0,90 las velocidades objetivo son 285,4 y 308,5 km/h. Aplicar la diferencia solo al objetivo del jugador en `updateSpeed`. Mantener la referencia habitual de `cruiseSpeed` para `moveTraffic` y `rowPace`, ya que subir ambas referencias anularía la ventaja relativa. Nunca superar el crucero por esta ayuda. Sin cargas, puntos extra, pases ficticios ni evento `boost`.
6. **Riesgo.** Usar `GRIP_HIT` para el primer prototipo. El guardarraíl quita una vida y deja 62 % de velocidad, sin detener la carrera. El golpe pleno con rival deja 76 % y quita una vida. El roce deja 96 % y conserva la vida. Un rival tocado jamás da pase. Mostrar la causa de barrera al chocar con el riel. Reservar chispas para el muro.
7. **Prioridad.** Salida de pista, roce o impacto anulan el intento antes de confirmar en ese subpaso. No iniciar durante invulnerabilidad, arco ni barrido. Congelar temporizadores al pausar y rearmar la lectura del mando al volver, sin convertir la pausa en una suelta válida. Limpiar al cambiar de era, reiniciar o reaparecer. Si un rival ocupa la trayectoria interior (distancia lateral menor que 0,32 de `u = 0,82`, entre −2 y +32 m), cerrar la boca para ese intento. Conservar las colisiones normales y una salida exterior. No mover rivales para abrir el canal.

## 3. La bajada del mirador

**Primera escena jugable.** Al terminar la lluvia se corta el alumbrado. Dos haces revelan una pared de roca a la derecha y, a la izquierda, el valle con un puñado de ventanas. Un coupé blanco y negro sale del cono de sombra. Antes de alcanzarlo aparece la primera cuneta vacía a la derecha. La segunda curva invierte el lado y ya obliga a decidir según el tráfico.

| # | Metros de pista | Curva y desnivel visual | Lectura |
|---|---|---|---|
| 1 | 0–320 | Recta plana | Arco despejado, objetivo de 2,5 s. Primer aviso a los 230 m. |
| 2 | 320–500 | Derecha +0,80 | Roca y canal ancho a la vista. El primer rival viene por fuera. |
| 3 | 720–900 | Izquierda −0,85 | El reflejo recorre el riel sobre el valle. Repetir al lado contrario. |
| 4 | 1100–1280 | Derecha +0,90 | El bosque se cierra. En Era Run puede terminar el reloj aquí. |
| 5 | 1430–1610 | Izquierda −0,90 | Pocos postes, el sonido de la rueda confirma el apoyo. |
| 6 | 1740–1920 | Derecha +0,95 | Último cambio rápido de lado. Se ven las luces del puerto. |
| 7 | 1920–2100 | Recta de enlace | Volver al inicio si aún faltan pases. El arco lo decide el modo. |

Entre curvas van rectas de 220, 200, 150 y 130 m. En cada horquilla bajar 2 m y en la recta siguiente recuperar 2 m suavemente. Así se cierra la altura a cero sin saltos al repetir. La sensación de descenso la refuerzan las laderas y luces por debajo del horizonte. Conservar las rampas de curvatura de 40 m de [track.mjs](../assets/track.mjs). Comprobar el límite suave a 0,88 que ya aplica el motor entre 220 y 420 m en la primera curva.

**Ajuste inicial.** Partir de `MEADOW_CFG` para evitar heredar nitro. Cuatro carriles continuos con centros ±0,25 y ±0,75, semiancho 272, hasta dos autos por fila. Entrada de práctica 280 km/h y crucero 320 km/h. Al cruzar conservar velocidad y posición. Dirección de entrada/salida 140/110 ms, agarre 40 ms, cámara 110 ms, freno 180 ms, `LATERAL 1,55`, `PUSH 0,43`, `LIFT 0,12`, `LIFT_M 12`. Primera fila a 2,6 s, intervalo 1,65 s, aparición a 88 m y cierre de 82 a 90 km/h en 20 pases. Primera fila simple, luego 35 % de dobles. Sin cambios de carril, monedas, botellas, estela, derrape puntuable, nitro ni línea.

**Viabilidad medida.** Con [stepRoad](../assets/road-sim.mjs) y [roadBot](../scripts/tests/core.mjs) a 60 Hz, semillas 1–30 por velocidad de entrada, probé en memoria el trazado y esos parámetros. Desde 280 km/h, 30/30 llegaron a 20 pases en 27,7–34,3 s, mediana 31,0 s. Desde 320 km/h, 30/30 en 26,1–34,3 s, mediana 29,4 s. Cero golpes y roces registrados. Se usó el tráfico normal aleatorio, sin fijar el primer rival ni implementar la cuneta. Esto comprueba que el recorrido base es superable y deja abierta la dificultad para personas.

## 4. Imagen, auto e instrumentos

1. **Escena.** Cielo azul tinta `#091327`, bosque `#112B2C`, asfalto seco `#283347`, zona iluminada `#536578`, riel mate `#8796A5`. Dos haces marfil solapados siguen la carretera unos 65 m. Los reflectores ámbar `#FFB346` anuncian el giro más allá del haz. Mantener negros los espacios entre postes. Evitar lluvia, espejos urbanos y luces bajo el auto.
2. **Coupé distintivo.** Propuesta compatible con [la identidad del jugador](../AGENTS.md) en la versión vigente. El primer rival es un coupé blanco tiza con zócalo negro, luneta dividida, cola corta y dos pilotos horizontales. Ubicarlo a la izquierda en la primera fila simple, fuera de la boca derecha. El jugador conserva rojo y marfil, cuatro focos y alerón. Los otros tres rivales son un compacto azul, un deportivo cobre y un fastback violeta. Si Gery quiere **conducir** el blanco y negro, hace falta aprobar una excepción solo en 2002. En ese caso conservar los cuatro focos y el alerón, cambiar el primer rival a azul y limitar la pintura al modelo local, incluido el icono y el cruce de salida.
3. **Contacto visible.** Franja rugosa `#BEEBE7`, canal oscuro y tres cortes transversales. Al apoyar, relleno oro `#FFDB62`. Después, separación oscura y postes rojos con barras diagonales blancas. A 360×640 pedir al menos 8 px CSS visibles de canal cerca de la rueda y 3 px de separación del riel. Si se pierde en perspectiva, ensanchar la marca previa y reforzar el borde. Alinear el primer contacto visual de la carrocería con `SIGN_X`, sin cambiar la posición de los rieles en otras pistas.
4. **Dos cámaras.** Vista exterior baja con leve carga hacia el exterior y ruedas fijas. En cabina, repetir las tres ranuras junto al borde correspondiente del tablero, pues el capó oculta la rueda. Iluminar el suelo también en cabina. Con movimiento reducido mantener el cambio de forma y color, quitar balanceo, inercia visual, sacudidas y destellos.
5. **Tablero 2002.** En los 440×320 lógicos, velocidad digital marfil y marcha ámbar a la derecha, arco corto de revoluciones, pases o reloj a la izquierda. La pista y el punto de contacto quedan despejados. Sin barra de nitro ni medidor nuevo. En vertical mantener juego y auxiliares en los dos tercios superiores y la zona táctil abajo. En PC comprobar también la ventana horizontal baja.

### Textos propuestos

Usar `touge` como identificador técnico. El nombre de salón va en la insignia con el prefijo «2002 · ». La ayuda aparece al acercarse a la primera boca libre tras el objetivo. Mostrar la orden de soltar desde la aproximación con el icono de rueda y reforzarla al contacto. El golpe de metal permite actuar sin tener que leer en 0,24 s. Confirmación de 0,65 s, una vez por apoyo.

| # | Idioma | eraTouge | gutterCue | gutterRelease | gutterDone |
|---|---|---|---|---|---|
| 1 | ES | TOUGE | PISA LA CUNETA | SUELTA | ¡BUENA! |
| 2 | EN | TOUGE | CATCH THE GUTTER | LET GO | NICE! |
| 3 | JA | 山みち | はしに よって | はなして | いいね！ |
| 4 | KO | 고갯길 | 안쪽 홈에 맞춰 | 손을 떼 | 좋아! |
| 5 | ZH | 山道 | 压住内沟 | 松开 | 漂亮！ |
| 6 | PT-BR | SERRA | PEGUE A CANALETA | SOLTE | BOA! |

## 5. Sonido

1. **Eurobeat original a 155 BPM.** Bombo a negras, bajo sincopado, sintetizador brillante de respuesta corta y acordes a contratiempo. Entrar con el pulso desde el primer segundo. Frase de ocho compases en 4/4 de unos 12,4 s para que Era Run alcance a oír la vuelta. Variar la respuesta en la segunda frase de Clásico. Sin muestras, melodías ajenas ni voces.
2. **Cuatro cilindros agudo.** Sierra filtrada y triángulo, caída breve de tono en cada cambio automático. La nota depende de la velocidad real. A oído, una curva bien tomada sostiene el régimen. Evitar el soplido del nitro.
3. **Goma, canal y choque.** Chirrido corto al cargar el neumático. Al entrar, golpe grave de 100–140 Hz con ataque metálico de 1,6 kHz audible en parlantes chicos. Durante el apoyo, dos golpecitos secos ligados a las ranuras. Bajar la música 3 dB durante 0,20 s al contacto. Al soltar el canal cesa la vibración. El riel produce raspado más largo y caída brusca de motor. Ninguna señal depende solo del estéreo.

## 6. Integración mínima propuesta

| # | Archivos bajo `assets/` | Cambio acotado |
|---|---|---|
| 1 | [eras.mjs](../assets/eras.mjs), [road-cfgs.mjs](../assets/road-cfgs.mjs), [track.mjs](../assets/track.mjs) | Insertar `touge` en `CHAIN` y `COCKPIT_ERAS`. Definir `TOUGE_CFG`, `ROAD_CFGS.touge` y la pista. Usar los acumulados automáticos. Compartir una sola descripción de las horquillas con la vista. |
| 2 | Nuevo `road-gutter.mjs`, [road-sim.mjs](../assets/road-sim.mjs) | Activar exclusivamente con `cfg.GUTTER`. Inicializar, limitar apoyo durante el movimiento, resolver choques antes de confirmar y ajustar solo la velocidad del jugador. Elegir la primera fila exterior sin cambiar la generación de otras eras. Reutilizar [road-hits.mjs](../assets/road-hits.mjs). |
| 3 | [engine.mjs](../assets/engine.mjs), [objective.mjs](../assets/objective.mjs), [tricks.mjs](../assets/tricks.mjs), [i18n.mjs](../assets/i18n.mjs) | Pasar un evento de contacto sin puntaje para sonido. Traducir las cuatro claves en los seis idiomas. En Touge asociar la causa `sign` a `hitWall`. No cambiar controles, récords ni reglas de victoria. |
| 4 | Nuevo `render/glide-touge.mjs`, [glide.mjs](../assets/render/glide.mjs), [glide-cars.mjs](../assets/render/glide-cars.mjs), [glide-hud.mjs](../assets/render/glide-hud.mjs), [cockpit.mjs](../assets/render/cockpit.mjs) | Reutilizar `createEra`, poses y proyección. Dibujar el haz sobre la calzada antes de los rivales en ambas vistas. El haz actual de `drawPlayer` se omite en cabina. Evitar duplicarlo. Ajustar el riel local al ancho del auto, pues `drawRails` usa un desplazamiento fijo. |
| 5 | [era-ui.mjs](../assets/era-ui.mjs), [evolution-gate.mjs](../assets/render/evolution-gate.mjs), [transition-view.mjs](../assets/render/transition-view.mjs) | Registrar vista e icono. Dividir el cruce explícito 2001 → 2003 en 2001 → 2002 y 2002 → 2003. Conservar el auto de origen durante el barrido y el arco de Calle al salir. |
| 6 | [arcade-tunes.mjs](../assets/arcade-tunes.mjs), [audio.mjs](../assets/audio.mjs), [main.mjs](../assets/main.mjs) | Agregar tema, motor y sonidos de entrada y apoyo. Detenerlos al salir, pausar, silenciar u ocultar la pestaña. |

**Fuera de assets.** Incorporar estilo de la era en [index.html](../index.html), incluir ambos módulos nuevos en [sw.js](../sw.js) y sincronizar la versión con la aplicación cuando se implemente. Actualizar las reglas de conteo y las referencias al aprobar el cambio.

### Pruebas que deben acompañar la implementación

1. [verify.mjs](../scripts/verify.mjs) fija meta, orden y umbrales. Conservar los primeros 13 hasta 236 y sustituir el último 262 por **256 y 282**. Registrar los módulos nuevos y un `scripts/tests/touge.test.mjs`. Mantener la prueba de 30 victorias, las 300 partidas sin intervención y los límites por etapa. El control actual de mediana completa admite 430–480 s. Medir de nuevo y ajustar el intervalo total por el tiempo de la etapa y el cruce, conservando una comprobación separada de las 15 eras previas sin ese tiempo. Evitar recortar otro nivel para cuadrar la suma.
2. En `scripts/tests/`, actualizar `era-run.test.mjs`, `seven-eras.test.mjs`, `early-levels.test.mjs`, `batch-2.test.mjs`, `fair-play.test.mjs` y `share.test.mjs` para 16 activas, 17 registros con HD, 15 cruces y meta 312. Medir el margen del reloj completo, hoy 250–280 s. Extender las listas de `cockpit`, `weight`, `road-hits` y `legacy` sin eliminar controles existentes. Verificar que Calle conserve su vida y que el selector oculte las eras futuras.
3. A 30, 60 y 120 Hz repetir izquierda y derecha con entrada idéntica. Comparar velocidad real al final de la zona de apoyo en una curva vacía con y sin enganche. Exigir una ventaja medible sin superar el crucero, una confirmación por curva y cero impulsos. Probar soltar a 0,15 s, mantener más de 0,24 s, corregir hacia fuera, permanecer fijo, boca bloqueada, muro, pausa, cambio de cámara y fin de vuelta con rueda apoyada. La primera horquilla debe admitir el gesto en las dos vistas.
4. En 360×640, 390×844 y 1280×720 identificar boca, rueda y peligro en silencio, en escala de grises y con movimiento reducido. Comprobar que el tablero no tape rivales, que ninguna franja pierda continuidad y que se pueda completar sin buscar el canal. Probar también en teléfono real. Mantener menos de 3.000 rectángulos por cuadro, menos de 200 nodos simultáneos y cero nodos musicales conectados en pausa.

**Evidencia y límites.** [Verificador actual](../scripts/verify.mjs) ejecutado sobre la base de 15 eras, `VERIFY OK: 4393 checks passed`. La prueba aislada de conducción se detalla en §3. **NO PROBADO** el enganche, la oposición dirigida del primer rival, las dos vistas, el audio, la comprensión del gesto, los textos en pantalla ni la carrera completa de 16 eras. La única decisión de identidad pendiente es si el coupé blanco y negro debe ser el auto conducible.
