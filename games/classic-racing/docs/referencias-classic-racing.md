# Referencias históricas y validación — Classic Racing (`v0.8.1`)

Documento de validación para Gery con las **12 etapas actuales** de `C:\Users\gery_\Code\mine\classic-racing` (`assets/eras.mjs`), desde 1974 hasta 2025, indicando la referencia histórica real, cómo se ve, cómo se siente el control y qué está implementado hoy.

> **Cómo usar esta lista:** marca `[x]` las que te calcen bien y anota al lado si alguna se parece demasiado a otra, si el manejo se siente muy moderno o si prefieres cambiar el juego de referencia de ese año.

---

## Tabla resumen de las 12 etapas (`v0.8.1`)

| # | Año y etiqueta | Referencia histórica real | Estudio | Vista y estética | Manejo / sensación implementada (`v0.8.1`) | Meta | Validar |
|---|---|---|---|---|---|---|---|
| **1** | **1974 · CRT** | *Speed Race* (*Wheels*, 1974) + *Gran Trak 10* (1974) + camión largo (*Fire Truck*, 1978) | Taito / Atari | Cenital B/N fósforo CRT, pilones, scanlines, manchas de aceite | Respuesta seca/pesada (`0.016/0.016`, vel. `1.50`), sin drift | 6 adelant. | `[ ]` |
| **2** | **1976 · NOCHE** | *Night Driver* (1976) | Atari | 1.ª persona nocturna: fondo negro y solo postes blancos reflectantes en perspectiva | Dirección firme con inercia de volante analógico (`0.080/0.033`, vel. `1.65`) | 14 s | `[ ]` |
| **3** | **1979 · MONACO** | *Monaco GP* (1979) | Sega | Primer salto a color cenital: asfalto oscuro, pasto verde, autos de color, puente angosto | Paso firme arcade temprano (`0.033/0.016`, vel. `1.65`) | 6 adelant. | `[ ]` |
| **4** | **1980 · RALLY** | *Rally-X* (1980) | Namco | Cenital color vivo con banderas amarillas opcionales (premio inmediato) | Giro ágil de callejón/laberinto (`0.016/0.016`, vel. `1.75`) | 6 adelant. | `[ ]` |
| **5** | **1981 · LCD** | Consolas portátiles LCD (*Game & Watch* / *Casio Great Racer* / *Mattel Auto Race*) | Varios | Interludio portátil: pantalla encogida en consola LCD con segmentos grises y beep | **Saltos discretos por carril** (3 carriles secos, sin interpolación suave) | 4 adelant. | `[ ]` |
| **6** | **1981 · TURBO** | *Turbo* (1981) | Sega | Primer salto a **pseudo-3D trasera** a color (ciudad → túnel → costa), auto deportivo de píxeles gruesos | Curvas muy suaves (`±0.15`), foco en tráfico denso (2 rivales simultáneos), manejo `0.050/0.033` | 8 adelant. | `[ ]` |
| **7** | **1985 · 8 BIT** | *Pole Position* (1982) / *Hang-On* / *F-1 Race* (NES 1984–85) | Namco / Nintendo | Pseudo-3D F1 8-bit: cielo azul, montaña al fondo, piano rojo/blanco, carteles al borde | Curvas marcadas de circuito F1, velocidad `190` | 16 adelant. | `[ ]` |
| **8** | **1991 · 16 BIT** | *Out Run* (1986) / *Top Gear* (SNES 1992) / *Super Monaco GP* (1990) | Sega / Kemco | Pseudo-3D 16-bit rica en color, palmeras/costa, horizonte detallado, música synth FM | Velocidad alta (`240`), respuesta fluida 16-bit | 24 adelant. | `[ ]` |
| **9** | **1993 · 32 BIT** | *Virtua Racing* (1992/32X) / *Ridge Racer* (1993) + ref. `@UnicoreRetro` (BX3D) | Sega / Namco | Polígonos flat-shaded 32-bit + **desbloqueo de vista cabina (`📷 CAM`)** | Velocidad `300`, soporte de **drift** | 32 adelant. | `[ ]` |
| **10** | **1997 · 64 BIT** | *Cruis'n USA* / *Mario Kart 64* / *Ridge Racer 64* | Nintendo / Namco | 3D suavizado estilo 64-bit, cielo degradado, vista cabina evolucionada | Velocidad `310`, +1 vida extra al llegar | 24 adelant. | `[ ]` |
| **11** | **2001 · 128 BIT** | *OutRun 2* / *Daytona USA 2001* / *Gran Turismo 3* | Sega / Polyphony | Estética 128-bit limpia, reflejos, cabina moderna | Velocidad `320`, ritmo arcade rápido | 24 adelant. | `[ ]` |
| **12** | **2025 · HD** | *Forza Horizon* / *Gran Turismo 7* (homenaje moderno estilizado) | Moderno | Estética HD limpia, iluminación y cabina moderna | Velocidad `330` (etapa final) | 24 adelant. | `[ ]` |

---

## Puntos específicos para tu validación

1. **1981 · TURBO vs 1985 · 8 BIT:** en `v0.8.1` ya se separaron curvas (`±0.15` en Turbo vs curvas F1 en 8-bit), tráfico doble y auto deportivo propio. ¿Te parecen suficientemente distintos al jugarlos seguidos, o preferirías que `1981 · TURBO` agregue la **ambulancia** (pendiente anotado para `v0.8.2`)?
2. **Años 1982–1984 (hueco entre 1981 y 1985):** en `docs/diseno-classic-racing-por-anio.md` quedaron investigados *Pole Position* (1982), *Enduro* (1983, ciclo día/noche/nieve), *Spy Hunter* (1983) y *Road Fighter* (1984) por si más adelante quieres sumar una segunda tanda de años intermedios.
3. **Sensación del control 1974–1981:** probar en celular y con tu **8BitDo** si el movimiento de `CRT`, `NOCHE`, `MONACO` y `RALLY` ya se siente fiel a la época o si prefieres aún menos suavizado (más «escalonado»).
4. **Audio por era:** actualmente WebAudio cambia el timbre por era (beep LCD, synth 8-bit/16-bit, motor más lleno en 32-bit+); pendiente confirmar si quieres sonidos más característicos en `1974 · CRT` (ruido blanco analógico) y `1980 · RALLY` (jingle breve al tomar bandera).
