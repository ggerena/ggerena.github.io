# Classic Racing v0.4.0: especificación para implementar

Repo de destino: `C:\Users\gery_\Code\mine\classic-racing` (no es un repositorio git: respaldar la carpeta antes de tocarla).

Todo está escrito y probado en `prototipo/`. **Camino corto:** aplicar el parche y comprobar.

```bash
cp -r /c/Users/gery_/Code/mine/classic-racing /c/Users/gery_/Code/mine/classic-racing-respaldo-v0.3.2
cd /c/Users/gery_/Code/mine/classic-racing
git apply --whitespace=nowarn /c/Users/gery_/Code/mine/classic-racing/docs/classic-racing-v0.4.0/v0.4.0.patch
node scripts/verify.mjs && km score . --format short
```

El parche parte de la v0.3.2 tal como estaba el 23-12-2026. Si no calza, integrar a mano por archivo, sin copiar la carpeta encima.

Imágenes: `comparacion.png` (arriba el original, abajo el prototipo), `capturas.png`, `transicion.png`, `celular-390px.png`. Música: `musica-32bit.wav`.

## 1. Decisión técnica

Se dibuja sobre Canvas 2D, sin dependencias ni archivos de imagen, pero no con `ctx.fill()`: `raster.mjs` pinta los triángulos píxel a píxel en 440 × 320 y entrega la imagen terminada. Así hay texturas, luz suave, niebla y profundidad correcta, con el tramado típico de los 32 bits, y el mundo se puede comprobar en Node sin navegador.

## 2. Archivos

| Archivo | Cambio |
| --- | --- |
| `assets/render/raster.mjs` | Nuevo. Triángulos con profundidad, luz, niebla, texturas, sombra y humo |
| `assets/render/poly-car.mjs` | Nuevo. Auto #3 y 6 rivales en 3 carrocerías |
| `assets/render/apex-view.mjs` | Nuevo. Cámara trasera baja, curvas y desniveles en metros |
| `assets/render/apex-textures.mjs` | Nuevo. Asfalto, público, letreros, edificios, túnel, roca, palmera |
| `assets/render/apex-sky.mjs` | Nuevo. Cielo, nubes gigantes, ciudad lejana, puente, faro y mar |
| `assets/render/apex-world.mjs` | Nuevo. Ciudad, túnel, viaducto, acantilado, pórticos y helicóptero |
| `assets/render/apex-fx.mjs`, `apex-hud.mjs` | Nuevos. Humo, chispas, monedas, franjas y marcadores |
| `assets/render/thirty-two-bit.mjs` | Nuevo. Junta todo |
| `assets/rave-band.mjs`, `assets/band-kit.mjs` | Nuevos. Banda techno y mezcla común con la de 16 bits |
| `assets/road-sim.mjs` | `APEX_CFG` y derrape |
| `assets/track.mjs` | Circuito `APEX`, 2.900 m |
| `assets/engine.mjs`, `eras.mjs`, `transition.mjs` | Cuarta era, arco a los 48, meta a los 80 |
| `assets/render/transition-view.mjs`, `evolution-gate.mjs` | Un mismo código para los arcos 16 y 32 BIT |
| `assets/audio.mjs`, `fm-band.mjs`, `music.mjs` | Tercera pista, motor y chirrido propios |
| `main.mjs`, `i18n.mjs`, `index.html`, `sw.js`, `feedback.mjs`, `README.md`, `AGENTS.md`, `scripts/verify.mjs` | Versión, caché `classic-racing-v10`, textos, carcasa metálica, postal y pruebas |

## 3. Reglas de juego

| Regla | Valor |
| --- | --- |
| Tramos | LCD 0–8, 8 bits 8–24, 16 bits 24–48, 32 bits 48–80 |
| Velocidad 32 bits | 240 → 300 km/h; con franja, hasta 355 |
| Inicio del derrape | Mantener el giro hacia adentro 0,12 s en una curva fuerte |
| Durante el derrape | No frena, sube hasta 12 km/h y la curva empuja menos hacia afuera |
| Término | Acaba la curva, se gira hacia afuera o se sale de la pista. Nunca se pierde lo ganado |
| Puntos | +1 cada 0,4 s, hasta 6 por curva |
| Manejo suave | Toques cortos no derrapan, no frenan y no quitan vidas |
| Aviso | `MANTÉN ► PARA DERRAPAR` en las curvas de los primeros 16 s, hasta el primer derrape |

Perillas en `APEX_CFG` (`road-sim.mjs`): `ROW_S` y `twoCarChance` cambian la dificultad; `DRIFT` cambia el derrape.

## 4. Mundo y pantalla

- Vuelta: ciudad con tribunas y paso elevado → túnel dorado → viaducto con puente → acantilado → túnel corto → ciudad.
- Arriba: puntaje, vidas, minimapa, avance dorado `52/80`, posición plateada (33 → 1), monedas. Abajo a la derecha: tacómetro con zona roja y `km/h`. Los botones siguen fuera de la imagen.
- El año visible es `32 BIT · 1993`, según el encargo; el plan decía 1995.
- Postal de victoria con los 4 autos y sus años.
- Movimiento reducido: sin inclinación de cámara, chispas, líneas de velocidad, línea de llegada ni helicóptero en movimiento; el cruce dura 400 ms.
- El cielo se pinta de a una fila por cuadro desde la portada, para que no haya pausa al llegar al tercer arco.

## 5. Música

Techno original a 142 BPM, 16 compases (27 s) en mi menor: bombo en cada tiempo, palmas, platillo a contratiempo, bajo secuenciado, acordes cortos, arpegio desde el compás 5 y melodía brillante. Volumen medio 0,057 frente a 0,045 de la de 16 bits.

## 6. Aceptación

| Comprobación | Exigido | Prototipo |
| --- | --- | --- |
| `node scripts/verify.mjs` | `VERIFY OK` | 928 comprobaciones |
| Bot en las 4 eras | 30/30 | 30/30, también evitando franjas |
| Sin tocar nada desde 32 bits | 0/30 victorias | 0/30 |
| Duración 32 bits | 30–58 s | 34,8 – 42,0 – 50,8 s |
| Carrera completa | 120–185 s | 132,7 – 145,6 – 166,4 s |
| Salto del auto en el tercer arco | ≤ 1 px | Cumple |
| Nodos de audio a la vez | < 200 | 95; al pausar, silenciar u ocultar no queda ninguno de música |
| `km score` | ≥ 70,7 | 72,5 |
| Parche aplicado sobre una copia del repo | Igual al prototipo | Igual, y `VERIFY OK` |

Tiempo por cuadro en Chrome de escritorio: 3 ms. Con el procesador frenado 4 veces, 16 ms; frenado 6 veces, 22 ms (unos 45 cuadros por segundo).

## 7. Falta comprobar

- Fluidez, tacto y sonido en un celular real: solo se simuló un procesador lento.
- La música se midió, pero nadie la escuchó. Si molesta algo, los volúmenes están en `VOICES` de `rave-band.mjs`.
- Una partida a mano: la partida completa en Chrome la jugó un bot.
- Revisión visual con Astra, que pide la regla de juegos antes de darlo por listo.

Restricción que sigue: ningún nombre de terceros en `.mjs` ni `index.html`; los letreros dicen CLASSIC, APEX, TURBO y RACING 93.
