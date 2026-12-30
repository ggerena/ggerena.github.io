# Classic Racing v0.3.2: especificación para implementar

Repo de destino: `C:\Users\gery_\Code\mine\classic-racing` (no es un repositorio git: respaldar la carpeta antes de tocarla).

Todo está escrito y probado en `prototipo/`. **Camino corto:** aplicar el parche y comprobar.

```bash
cd /c/Users/gery_/Code/mine/classic-racing
git apply --whitespace=nowarn /c/Users/gery_/Code/mine/classic-racing/docs/classic-racing-v0.3.2/v0.3.2.patch
node scripts/verify.mjs && km score . --format short
```

El parche parte de la v0.3.1 tal como estaba el 23-12-2026. Si no calza, integrar a mano por archivo, sin copiar la carpeta encima.

Imágenes: `antes-despues.png` (izquierda v0.3.1, derecha v0.3.2) y `capturas.png` (cruce, 4 idiomas y todos los dibujos).

## 1. Archivos

| Archivo | Cambio |
| --- | --- |
| `assets/render/coast-car-art.mjs` | Nuevo. Dibujo por piezas del convertible y de 5 rivales, en 3 poses |
| `assets/render/coast-shore.mjs` | Nuevo. Mar, espuma y arena (antes en `coast-world.mjs`) |
| `assets/render/coast-cars.mjs` | Solo colores, sombra y funciones de dibujo; mismas exportaciones |
| `assets/render/coast-props.mjs` | Palmeras, cartel, quitasol y arbusto |
| `assets/render/coast-sky.mjs` | Nubes con volumen, cerros e islas con palmeras |
| `assets/render/coast-world.mjs` | Usa lo anterior y no dibuja franjas fuera de pantalla |
| `assets/render/pixel-runs.mjs` | Une celdas iguales en bloques y elige el tamaño según distancia |
| `assets/render/evolution-gate.mjs` | Arco 16 BIT con postes, cuadros, banderines y sombra |
| `assets/render/sixteen-bit.mjs` | Alterna las 2 imágenes del pelo |
| `sw.js`, `index.html`, `main.mjs`, `feedback.mjs`, `README.md`, `AGENTS.md`, `scripts/verify.mjs` | Versión, caché `classic-racing-v9`, archivos nuevos y prueba más exigente |

No se tocan física, música, marcadores ni proyección (`engine`, `eras`, `road-sim`, `track`, `transition`, `audio`, `fm-band`, `music`, `coast-hud`, `coast-view`).

## 2. Qué cambia a la vista

| Elemento | Detalle |
| --- | --- |
| Convertible | Dibujado a 1 px por celda: 5 tonos de rojo con reflejos, luces rojo + ámbar + blanco con brillo, rejilla trasera, matrícula `CR 91`, escape doble por lado, espejos y parabrisas con reflejo |
| Ocupantes | Piloto de pelo castaño y polera azul; copiloto rubia con pelo al viento (2 imágenes, 7 cambios por segundo) |
| Giro | Aparece el costado con 4 tomas de aire y la rueda delantera; parabrisas y ocupantes se desplazan |
| Freno | Las luces rojas se encienden; el ámbar no cambia |
| Rivales | Amarillo: cupé en cuña. Azul: sedán. Verde agua: furgón con tabla de surf y cortinas. Blanco: deportivo con alerón y franjas azules. Morado: compacto redondeado |
| Palmeras | Tronco curvo con anillos y 4 tonos, hojas separadas en 5 verdes, cocos y sombra en la arena; 6 tamaños |
| Playa | Quitasol con toalla, arbustos, manchas y dunas suaves, borde de arena mojada |
| Mar | 7 tonos, destellos y 2 líneas de olas que crecen, avanzan y se deshacen, además de la espuma de la orilla |
| Cartel | Flecha curva, marco con reflejos, placa inferior y poste de 3 tonos |
| Nubes | Cúmulos con luz desde arriba a la izquierda, 4 tonos: `#fdfdfd`, `#e6eef7`, `#cddbec`, `#b0c6de` |
| Horizonte | Cerros azulados e islas verdes con palmeras pequeñas |

Todas las sombras caen a la derecha. Con movimiento reducido, pelo y olas quedan quietos.

## 3. Cómo se mantiene el límite de rectángulos

- `runsOf` prueba cortar cada dibujo por filas y por columnas, y se queda con el que usa menos bloques.
- Las nubes calculan la luz cada 2 filas y descartan manchas de menos de 4 celdas.
- Cada palmera se dibuja en su propio tamaño. Reducir una grande cierra los espacios entre hojas y queda como árbol redondo.

Perillas si hace falta bajar más: `shine` en `coast-car-art.mjs` (más alto, menos reflejos), `PALM_SIZES` en `coast-props.mjs`, cantidad de destellos (84) en `coast-shore.mjs`.

## 4. Aceptación

| Comprobación | Exigido | Prototipo |
| --- | --- | --- |
| `node scripts/verify.mjs` | `VERIFY OK` | 833 comprobaciones |
| Bot en las 3 eras | 30/30 | 30/30, también evitando franjas |
| Rectángulos por cuadro, peor caso | < 3.000 | 2.911 en `verify`; hasta 2.916 en 17 simulaciones de 60 s. Promedio cercano a 2.170 |
| `km score` | ≥ 70,6 | 70,7 |
| Parche aplicado sobre una copia del repo | Igual al prototipo | Igual |

`verify.mjs` ahora mide el límite también con el auto en ambos bordes y con tráfico simulado durante 60 s. La prueba anterior no lo veía: una versión intermedia pasaba con 2.931 y llegaba a 3.232 con tráfico.

Quedan unos 84 rectángulos de margen: cualquier detalle nuevo exige quitar otro.

Restricciones que siguen: ningún nombre de terceros en `.mjs` ni `index.html`; `#e01828` solo en el auto del jugador; `#48b0e8` y `#c8f4ff` en el mar.

## 5. Falta comprobar

- Fluidez en un celular real. En Chrome de escritorio una versión casi final, con algo más de detalle, tomó 1,7 ms por cuadro.
- Una partida completa jugada a mano: olas, pelo y cambio de tamaño de rivales y palmeras al acercarse solo se vieron en imágenes fijas.
