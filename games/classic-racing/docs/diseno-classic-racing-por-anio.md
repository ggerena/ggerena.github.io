# Diseño: Evolución de Classic Racing por año (Fase 0 y 1 — Juegos más antiguos)

> **Estado:** Propuesta inicial (en validación con Astra antes de programar).
> **Repo objetivo:** `C:\Users\gery_\Code\mine\classic-racing` (versión actual `v0.7.2`).
> **Restricción clave de diseño:** Mantener el control ultra-simple de **2 botones (`◄` `►` / `←` `→`)** y el peso liviano del bundle (renderizado procedural en Canvas 2D, sin sprites externos pesados).

---

## 1. Estado actual verificado (`v0.7.2`)

- **Progresión actual (`assets/eras.mjs` y `assets/transition.mjs`):** 7 saltos grandes por generación de hardware (`LCD 1981`, `8 BIT 1985`, `16 BIT 1991`, `32 BIT 1993`, `64 BIT 1997`, `128 BIT 2001`, `HD 2025`), con un total de `META_PASSES = 152` adelantamientos en modo Clásico (o 7 vueltas de 15 s en modo Evolución).
- **Franja superior actual (`index.html` + `assets/i18n.mjs`):**
  - `#subtitle`: muestra el rango completo `HISTORIA DE LAS CARRERAS · 1981 → 2025` (también en `attractSub`).
  - `.era-row`: muestra `#eraBadge` (`LCD · 1981`) a la izquierda y `#eraProgress` (`LCD → 8 BIT · 0/8`) a la derecha.
  - `#resultCars`: muestra las 7 miniaturas con sus años (`1981` … `2025`).
- **Oportunidad:** al mostrar el rango completo arriba (`1981 → 2025`) se quita el factor sorpresa y el encabezado se satura si agregamos muchos años. Además, arrancar en 1981 deja fuera toda la primera década fundacional de los juegos de carreras arcade (1974–1980).

---

## 2. Fase 0 — Referencias históricas verificadas (1974–1984)

Investigación de hitos reales de juegos de carreras para inspirar niveles diferenciados (sin usar marcas registradas ni nombres protegidos en el juego; usando homenajes claros por estética y mecánica):

| Año | Referencia histórica (real) | Estudio | Vista | Paleta / estética | Mecánica distintiva |
|---|---|---|---|---|---|
| **1974** | *Gran Trak 10* | Atari | Cenital fija (top-down) | Blanco y negro puro (CRT fósforo blanco sobre negro), pista marcada con puntos/pilones | Circuito con **manchas de aceite** que hacen patinar y tiempo límite |
| **1974** | *Speed Race* (*Wheels*) | Taito | Cenital con scroll vertical | Blanco y negro / celofán azul-verde sobre CRT | **Primer scroll vertical**: adelantar autos en carretera estrecha que se angosta |
| **1976** | *Night Driver* | Atari | **Primera persona nocturna** | Negro absoluto + **postes blancos reflectantes** que crecen en perspectiva | Conducir de noche guiado solo por los postes del borde y curvas ciegas |
| **1976** | *Sprint 2* | Atari | Cenital circuito | Blanco/gris/negro con bordes marcados | Carrera competitiva contra rivales en pista con muros y derrape |
| **1977** | *Super Bug* | Kee Games / Atari | Cenital scroll libre | Monocromo con overlay amarillo/verde | Esquivar charcos de aceite y obstáculos cuidando combustible |
| **1978** | *Fire Truck* | Atari | Cenital scroll | Blanco y negro, vehículo largo | Conducción de **vehículo largo/articulado** (inercia al doblar) |
| **1979** | *Monaco GP* | Sega | Cenital vertical a color | **Primer gran salto a color**: asfalto gris/negro, pasto verde, autos rojo/azul/amarillo | Tramos cambiantes: puente angosto, **hielo/grava** y túnel nocturno con focos |
| **1980** | *Rally-X* | Namco | Cenital laberinto | Azul/amarillo/rojo vivo, radar lateral | Recoger **banderas** antes que se acabe el combustible, evitando perseguidores |
| **1981** | *Turbo* | Sega | **Pseudo-3D trasera** | Color arcade brillante, túneles y costa | Adelantar cuota de autos con cambio de escenario (ciudad, túnel, mar) |
| **1981** | *Handheld LCD* (*Game & Watch / Mattel Auto Race*) | Varios | Segmentos LCD fijos | Verde/gris LCD con sombras de segmentos apagados | 3 carriles discretos con ritmo creciente (lo que hoy es el inicio actual) |
| **1982** | *Pole Position* | Namco | Pseudo-3D trasera F1 | Cielo azul, montaña Fuji, piano rojo/blanco, carteles | Curvas rápidas + **carteles al borde** que castigan salir de pista |
| **1982** | *Bump 'n' Jump* (*Burnin' Rubber*) | Data East | Cenital vertical | Color vivo, estaciones, puentes sobre agua | **Empujar rivales** contra el borde y saltar brechas |
| **1983** | *Enduro* | Activision (2600) | Pseudo-3D trasera | Bandas de color Atari 2600 | **Ciclo día/noche + niebla y nieve** (de noche solo se ven luces traseras) |
| **1983** | *Spy Hunter* | Bally Midway | Cenital vertical | Asfalto oscuro, agua azul, autos enemigos | Carretera con bifurcaciones, aceite y camiones de apoyo |
| **1984** | *Road Fighter* | Konami | Cenital vertical rápido | Color nítido 8-bit, costa/bosque | **Autos especiales que recargan combustible** y derrape al rozar |
| **1984** | *Excitebike* | Nintendo | Lateral (side-scroll) | Pista marrón/verde, rampas | Saltos en rampas y control de temperatura/turbo |

---

## 3. Fase 1 — Propuesta inicial de diseño

### 3.1. Simplificación del HUD superior y gancho social («¿Hasta qué año llegaste?»)

**Principio rector (aporte de Gery):** el gancho social del juego es que dos amigos puedan preguntarse **«¿Oye, hasta qué año llegaste?»**. Por eso el juego **no debe revelar de antemano hasta qué año llega** ni mostrar todos los años arriba como spoiler; el **año alcanzado** pasa a ser el hito protagonista en toda la experiencia:

1. **Eliminar el rango de años del encabezado:**
   - Cambiar `#subtitle` de `HISTORIA DE LAS CARRERAS · 1981 → 2025` a un subtítulo atemporal y corto (ej. `HISTORIA DE LAS CARRERAS` o quitarlo en pantalla chica para dar más aire al canvas).
   - Igual en `attractSub`: nunca revelar el año final antes de jugar.
2. **Barra de estado limpia (`.era-row`):**
   - Izquierda (`#eraBadge`): protagonismo total al **año actual** (ej. `1974 · CRT` o `1976 · NOCHE`), sin anunciar cuál año viene después.
   - Derecha (`#eraProgress`): solo el **progreso del nivel actual**, ej. `0/6` o una micro-barra de progreso (sin `LCD → 8 BIT` spoiler).
3. **Pantalla de resultado (`#result`) y botón Compartir (`#btnShare`):**
   - El titular/hito principal al terminar es el **año alcanzado** en grande (ej. `LLEGASTE A 1979` / `REACHED 1979`) junto a la mini-galería solo de los años desbloqueados en esa partida (sin mostrar casillas vacías ni spoilers de años futuros).
   - El texto copiado al pulsar **Compartir** gira en torno al mismo gancho: *«Llegué hasta 1979 en Classic Racing 🏎️ ¿Hasta qué año llegas tú?»* + enlace con `?r=share` / `?r=wa`.

### 3.2. Primera tanda de niveles por año (1974–1981): «Los orígenes» *(ajustada con Astra)*

Siguiendo la validación de Astra, usamos **hitos seleccionados (sin años de relleno)**, mantenemos **respuesta inmediata y consistente en `◄` `►`**, y aplicamos **una sola novedad jugable por nivel** con primera aparición segura. Así la primera tanda queda en **6 niveles afilados (~85–105 s en total)** antes de pasar a 1982–2025:

| # | Año | Nombre en juego | Referencia real | Vista y estética | Giro jugable único (solo `◄` `►`) | Condición de avance |
|---|---|---|---|---|---|---|
| **1** | **1974** | `1974 · CRT` | *Speed Race* / *Gran Trak 10* | Cenital blanco y negro CRT, bordes de puntos/pilones, scanlines sutiles | Primero autos simples; luego **manchas de aceite** (primera aparición segura) + camión largo rival (*Fire Truck* 1978 integrado sin meter inercia) | 6 adelantamientos |
| **2** | **1976** | `1976 · NOCHE` | *Night Driver* | **Primera persona nocturna**: fondo negro, solo postes blancos reflectantes + haz de focos | **Curvas ciegas por postes** que anticipan la salida clara; poco tráfico | Distancia / tiempo (~14 s) |
| **3** | **1979** | `1979 · MONACO` | *Monaco GP* | **Primer salto a color**: asfalto oscuro, pasto verde, autos de color | **Puente angosto** (cierra 1 carril de forma anunciada); reservamos hielo y túnel para niveles posteriores | 6 adelantamientos |
| **4** | **1980** | `1980 · RALLY` | *Rally-X* | Cenital color vivo, banderas amarillas y autos rojos | **Banderas opcionales** en pista: premio inmediato (puntos/turbo) sin agregar barra extra de combustible | 6 adelantamientos |
| **5** | **1981 A** | `1981 · LCD` | *Handheld LCD* (nivel actual) | **Interludio portátil**: la pantalla se encoge dentro de una consola LCD física con segmentos y beep electrónico | Ritmo discreto puro (3 carriles secos); funciona como cambio de dispositivo antes del gran salto 3D | 8–12 s (4–5 adelant.) |
| **6** | **1981 B** | `1981 · TURBO` | *Turbo* (Sega) | **Salto a pseudo-3D trasera a pantalla completa**: horizonte, ciudad → túnel → costa | Desaparece la consola portátil y explota la velocidad en perspectiva a color | 8 adelantamientos |

> **Nota de arquitectura (bundle liviano):**
> - Los niveles **1, 3 y 4** comparten **1 único motor/renderer cenital parametrizado** (`topdown.mjs`: paleta, manchas de aceite, camión largo, puente angosto, banderas).
> - El nivel **2 (1976 Noche)** usa la proyección existente (`road-projection.mjs`) dibujando solo postes blancos + focos.
> - El nivel **5 (1981 LCD)** reutiliza `render/lcd.mjs` dentro de un marco portátil breve.
> - El nivel **6 (1981 Turbo)** reutiliza `road-sim.mjs` / `eight-bit.mjs` con tema temprano.
> - En `assets/main.mjs`, el progreso del HUD debe mostrar el **avance del nivel actual (`3/6`)**, no el acumulado de toda la partida.

---

## 4. Validación con Astra (`codex` · `gpt-6.3-astra`, `reasoningEffort: "medium"`)

- **Veredicto:** **Aprobar con ajustes** (revisión estática en solo lectura; legibilidad y diversión en celular quedan pendientes de prueba real al implementar).
- **Ajustes incorporados arriba:**
  1. **Hitos seleccionados** sin relleno (se fusionó `1978 · CAMIÓN` como obstáculo/rival largo en vez de meter inercia que se sienta como lag de botón).
  2. **Una sola novedad por nivel** con primera aparición segura (`1979 · MONACO` prioriza solo el puente angosto; `1980 · RALLY` usa banderas con premio inmediato sin barra de combustible extra).
  3. **`1976 · NOCHE` por distancia/tiempo** (~14 s) en vez de exigir 6 adelantamientos con poco tráfico.
  4. **`1981 · LCD` como interludio portátil de 8–12 s** (encogiendo la pantalla a una consola física) para que el monocromo se perciba como guiño de dispositivo y no como retroceso tras 1979–1980 a color.
  5. **HUD y resultado sin spoilers:** quitar rango de años arriba, ocultar subtítulo en celular, mostrar progreso del nivel actual (`3/6`), y centrar la pantalla final y Compartir en **«¿Hasta qué año llegaste?»** mostrando solo los últimos 4–5 autos alcanzados (sin siluetas futuras).
