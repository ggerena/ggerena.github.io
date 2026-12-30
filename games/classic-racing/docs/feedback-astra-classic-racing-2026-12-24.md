# Revisión integral de *Classic Racing* (`v0.4.1`)

- **Fecha:** 2026-12-24
- **Modelo revisor:** Astra 6.3 (`codex` / `gpt-6.3-astra`, `reasoningEffort: high`) vía `delegate_task` en T3 Code
- **Coordinador:** Gemini Neon (`antigravity`)
- **Repositorio revisado:** `C:\Users\gery_\Code\mine\classic-racing` (sin `.git` ni `ESTADO.md`)
- **Chequeo local del coordinador:** `node scripts/verify.mjs` **928/928 OK**; `km score . --format short` = **`72.5 C`** (`files: 44`, `loc: 7434`, `cognitive: 50.9`, `duplication: 100.0`, `indentation: 100.0`, `halstead: 48.9`, `file: 89.7`).
- **Verificación en código real por el coordinador:** confirmados en los archivos originales los 3 fallos críticos y los 3 bugs técnicos principales (`apex-hud.mjs:110-118`, `main.mjs:315-323`, `main.mjs:391-393`, `road-sim.mjs:86-87` y `331`, `engine.mjs:346`, `main.mjs:66` vs `219`).

## Veredicto

**Ajustar y volver a medir antes de publicar en `itch.io` y PLiCy.** *Classic Racing* ya tiene identidad y gancho suficientes para ser el próximo lanzamiento y el n.º 2 del piloto japonés, pero conviene corregir primero los 3 fallos críticos y los 3 bugs técnicos confirmados para no perder jugadores por instrucciones confusas o fallos en portales.

---

## 🔴 Fallos críticos (verificados en código)

| Prioridad | Hallazgo | Evidencia | Corrección recomendada |
|---|---|---|---|
| 1 | **Seguir el aviso de derrape puede provocar un choque.** En 30 carreras simuladas, mantener la dirección indicada desde el primer aviso hasta sumar un punto causó 17 choques (vs. 0 conduciendo normal). El aviso no considera posición lateral ni tráfico. | `assets/render/apex-hud.mjs:110-118`, `assets/road-sim.mjs:209-254` | Enseñar el primer derrape en una curva amplia y despejada, con espacio para girar e indicando cuándo soltar. |
| 2 | **Se pierden vidas al abrir el modal de feedback.** Tocar `v0.4.1` o «Opina» abre el formulario sin pausar el juego ni soltar controles. | `assets/main.mjs:315-323`, `assets/main.mjs:414-430` | Pausar automáticamente al abrir feedback, liberar controles (`input.release()`) y dejar la carrera pausada al cerrar. |
| 3 | **Riesgo de pantalla bloqueada en portales (`itch.io` / PLiCy).** El acceso sincrónico a `navigator.serviceWorker` no tiene `try/catch` (el `.catch()` solo cubre la promesa) y no existe bandera de portal para desactivar SW e instalación. | `assets/main.mjs:391-393` | Desactivar SW e instalación en builds de portal y proteger `navigator.serviceWorker` con `try/catch`. (Ocurrencia real en ambos portales: `NO PROBADO`). |

---

## 🟡 Riesgos de ritmo, equilibrio y técnica

| Arista | Hallazgo | Evidencia |
|---|---|---|
| **Aceleradores 32 bits (bug confirmado)** | Las franjas periódicas de 32 bits nacen en `PAD_Z: 200`, pero `moveTraffic` elimina todo objeto con `item.z >= 180`. Desaparecen en el primer cuadro. `verify.mjs` solo prueba franjas en 16 bits. | `assets/road-sim.mjs:86-87`, `331`; `scripts/verify.mjs:1012` |
| **Transiciones (bug confirmado)** | `state.transitionGrace` recibe `timings.grace` pero nunca se aplica como invulnerabilidad en `road-sim.mjs`. Mantener dirección al cruzar el 3.er arco puede chocar a los 150 ms. | `assets/engine.mjs:346`, `assets/road-sim.mjs:348-360` |
| **Telemetría / Japón (bug confirmado)** | `createTracker` se ejecuta antes de que `paintUi()` actualice `document.documentElement.lang`, registrando `page_view` en `en` aunque el idioma guardado sea `ja`. | `assets/main.mjs:66`, `219` |
| **Primeros 60 s** | Buen ritmo (1.er adelantamiento 4,63 s; 1.er arco 18,87 s; 2.º arco 61,27 s), pero el salto de *tocar* (LCD) a *mantener* (8 bits+) queda poco explicado. | `assets/render/lcd.mjs:308-315`, `assets/input.mjs:76-81` |
| **Estrategia aburrida** | En 8 bits existe una franja estrecha entre carriles explotable por bot (30/30 a 120 Hz, 5/30 a 60 Hz, 0/30 a 30 Hz). Explotación humana `NO PROBADO`. | `assets/road-sim.mjs:26-29`, `289-290` |
| **Jugador apurado** | Si se pierde la captura del dedo en un gesto LCD, los toques posteriores sobre la pantalla se ignoran (los botones virtuales siguen funcionando). | `assets/input.mjs:61-65`, `82-112` |
| **Victoria / derrota** | La pantalla final no indica la causa específica del choque ni desglosa puntos por aceleradores en la victoria. | `assets/engine.mjs:315-321`, `assets/main.mjs:184-193` |
| **Pantallas pequeñas** | A 390 px el lienzo de 440 px baja a ~308 px (etiquetas LCD de 11 px quedan en ~7,7 px). En escritorio bajo hay riesgo de recorte por altura fija sin scroll. | `index.html:73-92`, `313-324`; `assets/render/lcd.mjs:238` |
| **Audio** | La música de 8 bits cicla cada 4,32 s (~9 repeticiones). El motor deja de subir de tono desde 204 km/h aunque el auto llega a 300 km/h. Fatiga auditiva `NO PROBADO`. | `assets/music.mjs:2`, `assets/audio.mjs:9-11`, `326-340` |
| **Rendimiento** | Sigue redibujando incluso en pausa y crea objetos temporales por cuadro en 32 bits. FPS reales `NO PROBADO`. | `assets/main.mjs:414-436`, `assets/render/thirty-two-bit.mjs:67-74` |

### Sensibilidad de equilibrio (simulación Astra, 60 Hz, 30 semillas)

| Intervalo de decisión del bot | Victorias |
|---|---:|
| 16,7 ms | 30/30 |
| 100 ms | 29/30 |
| 150 ms | 28/30 |
| 200 ms | 24/30 |
| 250 ms | 7/30 |

---

## 🟢 Fortalezas que NO hay que romper

- **Identidad clara:** el arco muestra la carretera de la siguiente era antes de cruzarlo y transforma auto, paisaje, consola, sonido y conducción (`transition-view.mjs:137-184`).
- **Progresión jugable real:** cada era introduce una mecánica nueva (3 carriles LCD → dirección continua → costa 4 carriles + aceleradores → polígonos 32 bits + derrape).
- **Duración ideal para web/portales:** 132,7–166,4 s (mediana 145,6 s), 0/300 victorias AFK.
- **Controles y accesibilidad:** botones grandes, prioridad al último dedo, flechas/A-D, pausa, `prefers-reduced-motion`, 4 idiomas en paridad (`es/en/pt/ja`).
- **Arquitectura limpia:** motor desacoplado del DOM, 928 checks automatizados y WebAudio contenido (111 y 95 nodos pico en 16 y 32 bits).

---

## 💡 Mejoras priorizadas

| Orden | Mejora | Impacto | Esfuerzo |
|---|---|---|---|
| 1 | Primer derrape seguro en curva despejada + aviso «¡Suelta!» | Muy alto | Medio |
| 2 | Pausar al abrir feedback + aplicar `transitionGrace` al cruzar arcos | Muy alto | Bajo |
| 3 | Modo portal (sin SW/instalación + `try/catch`) + corregir orden de idioma en telemetría | Muy alto | Bajo |
| 4 | Corregir `PAD_Z` (< 180) en 32 bits + recuperar gestos LCD interrumpidos | Alto | Bajo |
| 5 | Mensajes breves «Adelanta 8 autos» y «Mantén para girar» al entrar a 8 bits | Alto | Bajo |
| 6 | Adaptar altura de consola en pantallas bajas + subir legibilidad LCD | Alto | Medio |
| 7 | Variar bucle 8 bits, extender tono de motor hasta 300 km/h y pausar redibujos | Medio | Medio |

### ⭐ Mejora estrella — El primer derrape cinematográfico
Al entrar a 32 bits, reservar una curva amplia sin tráfico inmediato, marcar la trayectoria ideal, enseñar a mantener la dirección y mostrar **«¡Suelta!»** cuando el derrape enganche, rematando con humo, chispas y puntos (referencias: *Ridge Racer* + objetivos visuales de *Trackmania*).

### Ideas posteriores al piloto
- **Museo de generaciones** (*Gran Turismo*): convertir los 4 autos de la postal final en recuerdos desbloqueables.
- **Medallas por era** (*Trackmania*): premiar conducción limpia, monedas, aceleradores y derrapes.
- **Carrera diaria con semilla fija** (*Spelunky*): tráfico idéntico para comparar puntajes locales sin cuentas.

---

## Guía breve de *Blind Run* (prueba a ciegas)

1. Entregar el celular sin explicar nada: observar cuánto tarda en identificar su auto y entender `0/8`.
2. Ver la reacción al primer arco y si descubre solo que ahora debe **mantener** presionado.
3. Comprobar si entiende monedas, aceleradores y bordes de la pista.
4. Observar qué pasa con el primer aviso de derrape en 32 bits (¿pierde vida por obedecerlo?).
5. Al terminar, preguntar por qué perdió, qué recuerda y si quiere jugar otra vez.

---

## NO PROBADO

Celular real (`390 px`), escritorio de baja altura, teclado virtual en modal de feedback, audio escuchado en vivo, FPS y batería reales, comprensión humana, naturalidad del japonés, modo offline, ejecución efectiva dentro de `itch.io` y PLiCy, y envío real de eventos al Worker.
