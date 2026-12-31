# Classic Racing (`v0.8.30`) - Niveles activos y referencias

Catálogo actualizado de los **12 niveles activos** (1974–1997, 11 cruces, meta de 260 entre adelantamientos y banderas) según `assets/eras.mjs`. Los niveles de 2001 a 2004 quedan archivados para la próxima actualización «Era PS2».

Para el estudio exhaustivo de movimiento, tecnología histórica, sonido, controles por era y propuestas de cronología, ver [referencias-movimiento-eras.md](referencias-movimiento-eras.md).

## Niveles activos (12)

| Nivel | Año | Era (`id`) | Meta | Vista / estilo actual | Referencia clásica (homenaje) |
| --- | --- | --- | --- | --- | --- |
| 1 | **1974** | CRT (`crt`) | 14 | Vista aérea B/N, aceite y camión; desplazamiento plano `0°` | *Speed Race* (Taito, 1974) |
| 2 | **1976** | Noche (`night`) | 8 | 1.ª persona nocturna, postes en curvas, capó fijo | *Night Driver* (Atari, 1976) |
| 3 | **1979** | Mónaco (`monaco`) | 12 | Vista aérea primer color, puente que cierra carril; `0°` | *Monaco GP* (Sega, 1979) |
| 4 | **1980** | Rally (`rally`) | 10 banderas | Laberinto aéreo con cruces, rocas, perseguidores rojos y radar; giros de 90° con dos botones (izquierda y derecha del auto) | *Rally-X* (Namco, 1980) |
| 5 | **1981** | LCD (`lcd`) | 36 | Consola portátil, 3 carriles discretos | *Game & Watch* / portátiles LCD (1981) |
| 6 | **1981** | Turbo (`turbo`) | 16 | Tráfico propio (sedán, deportivo y furgón). Perspectiva trasera arcade: ciudad, túnel y costa; trasera rígida | *Turbo* (Sega, 1981) |
| 7 | **1985** | Fórmula (`eight-bit`) | 20 | Pseudo-3D trasero pixel art, pasto; motor continuo sin melodía | *Pole Position* (Namco, 1982) |
| 8 | **1991** | Costa (`sixteen-bit`) | 28 | Costa con colinas, 4 carriles, 3 botellas de nitro | *Out Run* / *Top Gear* (16-bit) |
| 9 | **1993** | Derrape (`thirty-two-bit`) | 32 | Circuito poligonal 3D, túnel, derrape y cámara cabina | *Ridge Racer* (Namco, 1993) |
| 10 | **1994** | Óvalo (`oval`) | 28 | Curvas peraltadas, acantilado tallado, arco 777, tribunas y estela (drafting) | *Daytona USA* (Sega, 1994) |
| 11 | **1995** | Antigravedad (`antigrav`) | 26 | Naves en pista elevada con franjas de aceleración | *Wipeout* (Psygnosis, 1995) |
| 12 | **1997** | Pradera (`sixty-four-bit`) | 30 | Pradera 3D con niebla suave | *Gran Turismo* / *Cruis'n* / era N64–PS1 |

## Niveles archivados (listos para «Era PS2»)

| Estado | Año | Era (`id`) | Nota |
| --- | --- | --- | --- |
| Archivado (`ARCHIVED`) | **2001** | Lluvia (`one-twenty-eight-bit`) | Ciudad lluviosa con reflejos. Conserva código, camino, música y dibujante. |
| Archivado (`ARCHIVED`) | **2002** | Touge (`touge`) | Bajada nocturna con horquillas y cuneta interior. Ver [diseño](diseno-era-2002-touge.md). |
| Archivado (`ARCHIVED`) | **2003** | Calle (`street`) | Nocturna urbana, roces (near miss) y nitro. |
| Archivado (`ARCHIVED`) | **2004** | Cumbre (`summit`) | Circuito de montaña a mediodía: pinos, boxes, tribuna, pianos rojo y blanco, trazada pintada, velocímetro analógico y marcha sugerida. |
| Archivado (`ARCHIVED`) | **2025** | HD (`modern-hd`) | Deshabilitado en `assets/eras.mjs` sin borrar su código; reservado como posible epílogo opcional. |

Los cinco niveles archivados no aparecen en el selector de carrera ni en la carrera clásica; el mensaje «Próximamente: 2001–2004» anuncia la próxima actualización PS2 al ganar.

## Choques y mecánicas por nivel (`v0.8.8`)

Los valores son decisiones de diseño, no medidas de los juegos originales.

| Nivel | Choque | Velocidad que conserva | Mecánica propia | Nitro |
| --- | --- | --- | --- | --- |
| 1974–1991 | Quita una vida y detiene la carrera | 0 % | La de cada nivel | Solo Costa: 3 botellas, +45 km/h por 1,2 s |
| 1993 · Derrape | Tocar a un rival no quita vidas; el muro sí. Sin trompo | 94 % lado, 80 % atrás, 65 % muro | Derrape | No |
| 1994 · Óvalo | Roce sin perder vida; golpe fuerte con coletazo, abolladura y 10 % menos de ritmo por 3 s | 90 % roce, 60 % golpe | Estela | No |
| 1995 · Antigravedad | Golpe pleno: una vida y bamboleo; roce y muro lateral: sin perder vida | 48 % golpe, 82 % roce, 70 % muro | Franjas de aceleración | No |
| 1997 · Pradera | Una vida, desvío leve | 68 % | Agarre progresivo | No |
| 2001 · Lluvia | Una vida, choque grande con detención | 0 % | Riesgo: 2 pasadas al ras | Impulso +30 km/h por 0,9 s |
| 2002 · Touge | El roce no quita vidas; el choque y el guardarraíl sí | 96 % roce, 76 % golpe, 62 % muro | Cuneta interior: soltar antes de 0,24 s | No |
| 2003 · Calle | Una vida, coletazo | 50 % | Roces: 3 celdas | +55 km/h por 1,6 s |
| 2004 · Cumbre | El roce no quita vidas; el choque y el muro sí. Golpe seco con corrección de 2° a 7° | 96 % roce, 76 % golpe, 62 % muro | Trazada: afuera, vértice y afuera | Sin nitro: +24 km/h por 1,4 s al salir de la curva |

### Trazada de Cumbre

- Centro de la línea: `x = -lado × 0,48 × cos(2πt)`, con `t` de 0 a 1 dentro de la curva. Tolerancia de ±0,20.
- Paga una vez por curva, desde el 80 % de ella, con 0,85 s sobre la línea y 0,20 s cerca del vértice. Pagar más tarde que el 65 % del diseño inicial evita que baste con quedarse quieto por dentro.
- Salirse más de 0,35 s reinicia la carga. Un rival sobre la línea la congela hasta 0,9 s y no se paga mientras la tape.
- Diseño: Astra (28-12-2026). `NO PROBADO` en un celular real: comodidad con dos botones, sonido y rendimiento.

Referencias (28-12-2026): [Daytona USA, marzo de 1994, SEGA](https://www.sega.jp/history/arcade/product/9116/) · [Ridge Racer, capturas oficiales](https://www.arcadearchives.com/ridgeracer/) · [motor de Pole Position en MAME](https://raw.githubusercontent.com/mamedev/mame/master/src/mame/namco/polepos_a.cpp) · [nitro limitado de Top Gear, 1992](https://www.gamesdatabase.org/Media/SYSTEM/Nintendo_SNES/manual/Formated/Top_Gear_-_1992_-_Gremlin_Graphics_Software.pdf#page=12) · [turbo en Rad Racer, 1987](https://www.gamemite.com/games/rad-racer/cheats/).

`NO PROBADO`: el video arcade de Ridge Racer no se pudo reproducir; la ausencia total de humo y la reacción exacta de cada choque se apoyan en el recuerdo de Gery y en las capturas.

## Peso y agarre 1997–2004 (`v0.8.10`)

| Nivel | Respuesta de los neumáticos | Freno a fondo | Baja antes de la curva | Cámara | Luz |
| --- | --- | --- | --- | --- | --- |
| Pradera | 50 ms | 0,35 s | hasta 5 % | 120 ms | Bruma clara, suspensión blanda |
| Lluvia | 90 ms | 0,70 s, menos fuerza | hasta 6 % | 150 ms | Tormenta azul, reflejos, agua de los neumáticos |
| Calle | 30 ms | 0,25 s | hasta 5 % | 120 ms | Noche seca, neón y estelas de focos |
| Cumbre | inmediata | 0,14 s, más fuerza | hasta 9 % | 100 ms | Mediodía nítido, sombra marcada |

Pendiente para una próxima versión: aerofrenos en Antigravedad, voz y rock originales en Óvalo, y choques más propios entre 1974 y 1991.
