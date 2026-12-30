# Referencias por era y nivel: `classic-racing`

> **Propósito:** mapear exactamente las **14 eras activas y 1 archivada** de `classic-racing` (`v0.8.6`) con los videojuegos clásicos reales que representan, y listar qué rescatar de cada uno en visual, cámara, mecánica, HUD y audio.
> **Fecha:** 27-12-2026 · **Base leída (solo lectura):** `C:\Users\gery_\Code\mine\classic-racing` (`README.md`, `assets/eras.mjs`, `assets/road-cfgs.mjs`, `assets/track.mjs`, `assets/render/glide-themes.mjs`, `assets/arcade-tunes.mjs`, `assets/club-tunes.mjs`).

## Mapa general de `classic-racing` (`v0.8.6`)

- **Total de eras activas:** 14 (13 arcos de evolución sin frenar la carrera). `2025 · HD` quedó archivada en `v0.8.6`.
- **Meta clásica:** **210 adelantamientos** · **3 vidas** (algunas eras dan `+1 vida` con tope de 3).
- **Modo `Era Run`:** 15 s por era (~4 min en total).
- **Canvas lógico:** `440 × 320`.

| # | Era en repo | `id` | Meta / dur. | Crucero real (km/h) | Referentes reales principales |
|---:|---|---|---|---:|---|
| 1 | `1974 · CRT` | `crt` | 6 adel. | 110 | *Speed Race* (Taito, 1974) |
| 2 | `1976 · NOCHE` | `night` | 14 s | 130 | *Night Driver* (Atari, 1976) |
| 3 | `1979 · MONACO` | `monaco` | 6 adel. | 110 | *Monaco GP* (Sega, 1979) |
| 4 | `1980 · RALLY` | `rally` | 6 adel. | 110 | *Rally-X* (Namco, 1980) |
| 5 | `1981 · LCD` | `lcd` | 4 adel. | por pasos | *Auto Race* (Mattel, 1976), *Game & Watch* (1980–1991), *Tomy Racing Turbo* |
| 6 | `1981 · TURBO` | `turbo` | 8 adel. | 190 | *Turbo* (Sega, 1981) |
| 7 | `1985 · 8 BIT` | `eight-bit` | 16 adel. | 180 | *Pole Position* (1982), *Hang-On* (1985), *Rad Racer* (1987) |
| 8 | `1991 · 16 BIT` | `sixteen-bit` | 24 adel. | 240 | *OutRun* (1986), *Super Hang-On* (1987), *F-Zero* (1990), *Top Gear* (1992) |
| 9 | `1993 · 32 BIT` | `thirty-two-bit` | 32 adel. | 300 | *Virtua Racing* (1992), *Ridge Racer* (1993) |
| 10 | `1994 · ÓVALO` | `oval` | 20 adel. (+1 vida) | 320 | *Daytona USA* (Sega AM2, 1994) |
| 11 | `1995 · ANTIGRAV` | `antigrav` | 20 adel. | 360 | *WipEout* (Psygnosis, 1995) |
| 12 | `1997 · 64 BIT` | `sixty-four-bit` | 24 adel. (+1 vida) | 310 | *Sega Rally Championship* (1994), *Top Gear Rally* (1997), *Gran Turismo* (1997) |
| 13 | `2001 · 128 BIT` | `one-twenty-eight-bit` | 24 adel. | 320 | *Burnout* (2001), *Gran Turismo 3* (2001), *Project Gotham Racing* (2001) |
| 14 | `2003 · CALLE` | `street` | 20 adel. (+1 vida) | 325 | *Need for Speed: Underground* (EA Black Box, 2003) |
| — | `2025 · HD` (archivada) | `modern-hd` | 24 adel. | 330 | *Horizon Chase* (2015), *Art of Rally* (2020), *Forza Horizon 5* (2021), *Gran Turismo 7* (2022) |

> El año del nivel es un hito de ambientación; los referentes pueden ser anteriores o posteriores (*Rad Racer* 1987 en 1985, *Top Gear* 1992 en 1991). *R4: Ridge Racer Type 4* es de **1998** (Japón, 3-12-1998): influencia posterior al nivel 1993, no su referente. Crucero real según `assets/road-cfgs.mjs`; la columna `speed` de `eras.mjs` no es la velocidad de pista.

---

## Desglose por era

### 1. `1974 · CRT` (`crt`)
- **En `classic-racing`:** vista cenital en blanco y negro, recta (`STRAIGHT_ROAD`), manchas de aceite (el primer resbalón no quita vida), camión largo cada 4 autos. Meta: 6 adelantamientos.
- **Referencia real:** ***Speed Race*** (Taito, 1974; distribuido como *Wheels* en EE. UU. por Midway), diseñado por Tomohiro Nishikado. Primer juego de carreras con **scroll vertical**.
- **Qué rescatar:**
  - *Visual / paleta / horizonte:* fósforo CRT blanco/negro, bordes gruesos de pista y siluetas de alto contraste sin horizonte.
  - *Cámara / proyección:* cenital ortogonal pura (`topdown.mjs`).
  - *Mecánica clave / feel:* esquiva limpia con lectura lateral inmediata y peligros simples (aceite/camión).
  - *HUD:* marcador numérico mínimo en la parte superior, tipo gabinete arcade.
  - *Audio / música:* pulsos simples de motor y beep de choque/adelantamiento (sin música continua).
- **Fuente verificada:** https://en.wikipedia.org/wiki/Speed_Race

---

### 2. `1976 · NOCHE` (`night`)
- **En `classic-racing`:** primera persona nocturna con curvas (`NIGHT_ROAD`); postes laterales anuncian la curva; avance por tiempo (14 s).
- **Referencia real:** ***Night Driver*** (Atari, 1976), uno de los primeros juegos de carreras en **primera persona**.
- **Qué rescatar:**
  - *Visual / paleta / horizonte:* fondo negro total; solo postes reflectantes blancos y silueta/capó del auto guían el ojo.
  - *Cámara / proyección:* perspectiva de punto de fuga central donde los postes escalan en tiempo real al avanzar.
  - *Mecánica clave / feel:* leer la dirección de la curva con anticipación por el cierre de los postes; mantener la tensión por tiempo.
  - *HUD:* timer, puntaje y marcha/velocidad mínimos en blanco.
  - *Audio / música:* zumbido de motor básico y alerta seca en curva/roce.
- **Fuente verificada:** https://en.wikipedia.org/wiki/Night_Driver_(video_game)

---

### 3. `1979 · MONACO` (`monaco`)
- **En `classic-racing`:** cenital a primer color, puente anunciado que cierra un carril (`HAZARD: 'bridge'`). Meta: 6 adelantamientos.
- **Referencia real:** ***Monaco GP*** (Sega, 1979). Éxito masivo de arcade con cambios de pista, túneles y variaciones de luz/clima.
- **Qué rescatar:**
  - *Visual / paleta / horizonte:* transición histórica del blanco y negro al primer color sólido (asfalto oscuro, verdes/azules vivos, autos primarios).
  - *Cámara / proyección:* vista cenital vertical rápida con sensación de estrechamiento al entrar al puente.
  - *Mecánica clave / feel:* aviso claro antes de un cuello de botella (`bridge`) para dar tiempo de reacción justo.
  - *HUD:* puntaje/adelantamientos y vidas visibles con bloques simples de color.
  - *Audio / música:* SFX arcade más definidos (motor agudo, aviso de puente).
- **Fuente verificada:** https://en.wikipedia.org/wiki/Monaco_GP_(video_game)

---

### 4. `1980 · RALLY` (`rally`)
- **En `classic-racing`:** cenital en color con **banderas opcionales** (`+2 pts`, `COIN_CHANCE: 0.9`). Meta: 6 adelantamientos.
- **Referencia real:** ***Rally-X*** (Namco, 1980), pionero en **música de fondo continua** y minimapa/radar junto con la recolección de banderas.
- **Qué rescatar:**
  - *Visual / paleta / horizonte:* contraste nítido entre suelo claro/tierra, autos de colores y banderas llamativas que invitan a desviarse.
  - *Cámara / proyección:* cenital ágil con buena visión periférica.
  - *Mecánica clave / feel:* riesgo/recompensa opcional (salir de la línea segura para atrapar la bandera).
  - *HUD:* indicador de banderas/bonos + minimapa limpio (concepto clave de *Rally-X*).
  - *Audio / música:* primera melodía continua alegre y repetitiva (estilo arcade temprano).
- **Fuente verificada:** https://en.wikipedia.org/wiki/Rally-X

---

### 5. `1981 · LCD` (`lcd`)
- **En `classic-racing`:** pantalla reducida dentro de una carcasa portátil (`handheld.mjs`), monocromática por segmentos, 3 carriles discretos, 4 adelantamientos.
- **Referencias reales:**
  - ***Auto Race*** (Mattel, 1976): primer juego electrónico portátil completamente digital (LED rojo, 3 carriles).
  - ***Game & Watch*** (Nintendo, 1980–1991): estética de segmentos LCD fijos y carcasa icónica.
  - ***Tomy Racing Turbo* / *Turnin' Turbo Dashboard*** (Tomy, inicios de los 80): juguete electromecánico icónico de conducción portátil (y *Thundering Turbo* de la línea Tomytronic 3D).
- **Qué rescatar:**
  - *Visual / paleta / horizonte:* pantalla gris-verdosa con siluetas LCD fijas («apagadas» tenuemente al fondo) y marco físico de consola.
  - *Cámara / proyección:* vista cenital fija en grilla de 3 carriles y pasos discretos (`tickMsForEra`).
  - *Mecánica clave / feel:* ritmo mecánico/metronómico que acelera gradualmente (`baseTickMs: 600` → `minTickMs: 540`).
  - *HUD:* dígitos de 7 segmentos integrados en la misma pantalla LCD.
  - *Audio / música:* bips piezoeléctricos cortos en cada paso.
- **Fuentes verificadas:**
  - https://en.wikipedia.org/wiki/Mattel_Auto_Race
  - https://en.wikipedia.org/wiki/Game_%26_Watch

---

### 6. `1981 · TURBO` (`turbo`)
- **En `classic-racing`:** primera vista trasera pseudo-3D con ciudad, túnel y costa (`TURBO_ROAD`). Meta: 8 adelantamientos.
- **Referencia real:** ***Turbo*** (Sega, 1981; programado por Steve Hanawa). Pionero de la **perspectiva trasera en tercera persona** y escalado de sprites a todo color con cambios de escenario (ciudad, túnel, costa).
- **Qué rescatar:**
  - *Visual / paleta / horizonte:* cambio dramático de escenografía en una misma vuelta (ciudad → túnel → costa) como sorpresa visual.
  - *Cámara / proyección:* detrás del auto con horizonte bajo y franjas de pista escalando hacia el frente.
  - *Mecánica clave / feel:* sensación de velocidad saltando de ~85 a 150 y esquiva con curvas suaves.
  - *HUD:* velocidad y marcador estilo tablero arcade de los 80.
  - *Audio / música:* voz de motor continua más rica y melodía arcade temprana.
- **Fuente verificada:** https://en.wikipedia.org/wiki/Turbo_(video_game)

---

### 7. `1985 · 8 BIT` (`eight-bit`)
- **En `classic-racing`:** giro continuo (`CIRCUIT`), curvas que empujan hacia afuera, pasto que frena, cartel lateral mortal, monedas opcionales (`+2 pts`), música de onda cuadrada. Meta: 16 adelantamientos.
- **Referencias reales:**
  - ***Pole Position*** (Namco, 1982): consagró la fórmula trasera con circuito, carteles laterales y clasificación/adelantamientos.
  - ***Hang-On*** (Sega, 1985, Yu Suzuki): estrenó la tecnología **Super Scaler** y sensación arcade rápida.
  - ***Rad Racer*** (Square, 1987, NES): clásico 8 bits pseudo-3D con énfasis en velocidad, atardecer/color y música seleccionable.
- **Qué rescatar:**
  - *Visual / paleta / horizonte:* pixel art limpio con nubes/montañas en paralaje, bandas de pasto/asfalto alternadas para leer velocidad y carteles laterales grandes.
  - *Cámara / proyección:* pseudo-3D por líneas horizontales (*scanlines*) con curva progresiva.
  - *Mecánica clave / feel:* fuerza centrífuga en curva (`PUSH: 0.8`) + penalización clara al pisar el pasto + monedas para incentivar trazadas arriesgadas.
  - *HUD:* píxeles nítidos, puntaje, vidas y barra/meta visible.
  - *Audio / música:* chiptune de onda cuadrada (NES-style) con ritmo movido.
- **Fuentes verificadas:**
  - https://en.wikipedia.org/wiki/Pole_Position_(video_game)
  - https://en.wikipedia.org/wiki/Hang-On
  - https://en.wikipedia.org/wiki/Rad_Racer

---

### 8. `1991 · 16 BIT` (`sixteen-bit`)
- **En `classic-racing`:** costa con colinas (`COAST_ROAD`), 4 carriles, franjas de aceleración (`+3 pts`), música FM (`fm-band.mjs`). Meta: 24 adelantamientos.
- **Referencias reales:**
  - ***OutRun*** (Sega, 1986, Yu Suzuki): costa soleada, palmeras, colinas, **Super Scaler** y música icónica de Hiroshi Kawaguchi.
  - ***Super Hang-On*** (Sega, 1987): refinó el escalado y adoptó la selección musical de *OutRun*.
  - ***F-Zero*** (Nintendo, 1990, SNES): uso de Modo 7 y franjas de aceleración (*boost pads*) sobre pista rápida.
  - ***Top Gear*** (Gremlin Graphics / Kemco, 1992, SNES): referente en 16 bits por ritmo, nitros y música memorable (Barry Leitch).
- **Qué rescatar:**
  - *Visual / paleta / horizonte:* azul turquesa de mar, cielo soleado, arena clara y autos con 3 ángulos de giro (`coast-car-art.mjs`).
  - *Cámara / proyección:* pseudo-3D con **elevación/lomas** (`rise`), que esconden y revelan tráfico.
  - *Mecánica clave / feel:* 4 carriles amplios para adelantamientos fluidos + *boost pads* en el asfalto (`BOOST_KMH: 55`).
  - *HUD:* estilo 16 bits colorido y limpio con indicador de velocidad y avance.
  - *Audio / música:* síntesis **FM** (estilo Mega Drive / arcade Sega) con bajo funky, piano/acordes y melodía veraniega.
- **Fuentes verificadas:**
  - https://en.wikipedia.org/wiki/Out_Run
  - https://en.wikipedia.org/wiki/Super_Hang-On
  - https://en.wikipedia.org/wiki/F-Zero_(video_game)
  - https://en.wikipedia.org/wiki/Top_Gear_(video_game)

---

### 9. `1993 · 32 BIT` (`thirty-two-bit`)
- **En `classic-racing`:** primer circuito **poligonal** (`APEX_ROAD`: `city`, `tunnel`, `viaduct`, `cliff`), música techno (`rave-band.mjs`), mecánica de **derrape** (`+1 pt` cada `0,4 s`, hasta 6 por curva), vista cabina disponible (`COCKPIT_ERAS`). Meta: 32 adelantamientos.
- **Referencias reales:**
  - ***Virtua Racing*** (Sega AM2, 1992, Model 1): pionero en **polígonos 3D reales** en carreras y cambio de cámara.
  - ***Ridge Racer*** (Namco, 1993, System 22 / PS1 1994): texturas en 3D, estética arcade costera/túnel/acantilado, **derrape amplio** y música techno/rave.
  - *(Ver también el dossier dedicado [ridge-racer-type-4.md](../../shuto-98/docs/ridge-racer-type-4.md) para el salto estético de 1998.)*
- **Qué rescatar:**
  - *Visual / paleta / horizonte:* triángulos 3D planos/texturizados con niebla de distancia, transición ciudad → túnel → viaducto → acantilado y cielos vivos.
  - *Cámara / proyección:* 3D real con perspectiva y opción de cámara exterior/cabina (`CAM`).
  - *Mecánica clave / feel:* iniciar drift manteniendo el giro hacia adentro en curva rápida, premiado con puntaje periódico (`DRIFT.tick: 0.4`).
  - *HUD:* avisos claros de drift (`MANTÉN` / `¡SUELTA!`) y marcador limpio estilo arcade 32 bits.
  - *Audio / música:* **techno / rave** rápido que empuja la entrada a curva y el derrape.
- **Fuentes verificadas:**
  - https://en.wikipedia.org/wiki/Virtua_Racing
  - https://en.wikipedia.org/wiki/Ridge_Racer_(video_game)

---

### 10. `1994 · ÓVALO` (`oval`)
- **En `classic-racing`:** *superspeedway* con curvas peraltadas a la izquierda (`OVAL_ROAD`: `stands`, `bank`, `shore`, `tunnel`), mecánica de **estela / rebufo** (`DRAFT`: +3 pts e impulso), `+1 vida`, música *funky speedway rock* (`OVAL_TUNE`, 148 BPM). Meta: 20 adelantamientos.
- **Referencia real:** ***Daytona USA*** (Sega AM2, 1994, Model 2; dirección Toshihiro Nagoshi). Referente absoluto de óvalos NASCAR arcade, tribunas vibrantes, enlaces multijugador y banda sonora cantada (Takenobu Mitsuyoshi).
- **Qué rescatar:**
  - *Visual / paleta / horizonte:* colores saturados de sol de estadio, tribunas llenas, curvas peraltadas amplias y cielo azul limpio.
  - *Cámara / proyección:* cámara que se inclina levemente en el peralte, reforzando la sensación de velocidad en curva larga.
  - *Mecánica clave / feel:* **drafting / estela** celeste detrás de rivales (`hold: 0.24 s`) para incentivar maniobras de adelantamiento táctico.
  - *HUD:* cue claro `SIGUE LA ESTELA` → `¡ESTELA! +3`, estilo tablero de stock car.
  - *Audio / música:* rock/funk energético de estadio a ~148 BPM con bajo *slap* y leads alegres.
- **Fuente verificada:** https://en.wikipedia.org/wiki/Daytona_USA_(video_game)

---

### 11. `1995 · ANTIGRAV` (`antigrav`)
- **En `classic-racing`:** naves sobre pista elevada al atardecer (`ANTIGRAV_ROAD`: `launch`, `skyway`, `towers`, `tunnel`), velocidad máxima (`360`), muchas franjas de aceleración (`PAD_S: 3`), **muro de energía** anunciado que cierra un carril, música trance hipnótica (`ANTIGRAV_TUNE`, 140 BPM). Meta: 20 adelantamientos.
- **Referencia real:** ***WipEout*** (Psygnosis, 1995, PS1/PC). Definió el subgénero antigravedad futurista, la estética industrial de *The Designers Republic* y la banda sonora techno/electrónica licenciada (Leftfield, Orbital, The Chemical Brothers).
- **Qué rescatar:**
  - *Visual / paleta / horizonte:* pista elevada sobre rascacielos al atardecer, señalética futurista industrial y contraste frío/neón sobre cielo cálido.
  - *Cámara / proyección:* sensación de flotación rápida sobre la pista y fuertes cambios de elevación (`rise` de ±4–5).
  - *Mecánica clave / feel:* encadenar *speed pads* a máxima velocidad esquivando el muro de energía anunciado (`HAZARD_WARN_S: 2.9`).
  - *HUD:* tipografía geométrica/técnica y avisos de peligro inmediatos (`¡MURO!`).
  - *Audio / música:* **trance / electrónica** a ~140 BPM con pads atmosféricos, arpegios y bombo 4×4.
- **Fuente verificada:** https://en.wikipedia.org/wiki/Wipeout_(video_game)

---

### 12. `1997 · 64 BIT` (`sixty-four-bit`)
- **En `classic-racing`:** pradera, lago y bosque con **niebla suave** (`MEADOW_THEME`: `field`, `lake`, `forest`), sprites suavizados (`glide`), `+1 vida`, música **breakbeat** (`BREAK_TUNE`, 155 BPM). Meta: 24 adelantamientos.
- **Referencias reales:**
  - ***Sega Rally Championship*** (Sega, 1994/1995): referencia en superficies y sensación de rally en tierra/pradera.
  - ***Top Gear Rally*** (Boss Game Studios / Midway & Kemco, 1997, N64): icono de la era 64 bits con paisajes abiertos, niebla y suspensión/clima.
  - ***Gran Turismo*** (Polyphony Digital, 1997, PS1): el gran salto de realismo, suavizado visual y progresión en consola.
- **Qué rescatar:**
  - *Visual / paleta / horizonte:* tonos naturales (verde pradera, azul lago, cielo despejado) con niebla atmosférica suave (`fog: [196, 222, 236]`, `haze: 92`) típica de N64.
  - *Cámara / proyección:* transición visual desde polígonos duros de 32 bits a formas más suaves y redondeadas.
  - *Mecánica clave / feel:* conducción fluida y orgánica de ritmo intermedio (310) para dar respiro tras Antigrav (360).
  - *HUD:* limpio y legible sobre tonos claros de día.
  - *Audio / música:* **breakbeat / drum & bass** ligero a ~155 BPM con bajo *slap* y leads suaves.
- **Fuentes verificadas:**
  - https://en.wikipedia.org/wiki/Sega_Rally_Championship
  - https://en.wikipedia.org/wiki/Top_Gear_Rally
  - https://en.wikipedia.org/wiki/Gran_Turismo_(1997_video_game)

---

### 13. `2001 · 128 BIT` (`one-twenty-eight-bit`)
- **En `classic-racing`:** ciudad nocturna lluviosa con **reflejos en el asfalto** (`NEON_THEME`: `downtown`, `bridge`, `wet: true`, `mirror: 0.62`, `bloom: 0.62`), música **house** (`HOUSE_TUNE`, 128 BPM). Meta: 24 adelantamientos.
- **Referencias reales:**
  - ***Burnout*** (Criterion Games, 2001): velocidad agresiva, tráfico urbano y estética arcade de sexta generación.
  - ***Gran Turismo 3: A-Spec*** (Polyphony Digital, 2001, PS2): salto de iluminación, reflejos en carrocería y pistas nocturnas/mojadas en 128 bits.
  - ***Project Gotham Racing*** (Bizarre Creations, 2001, Xbox): ciudades nocturnas detalladas y recompensa por estilo de manejo (*Kudos*).
- **Qué rescatar:**
  - *Visual / paleta / horizonte:* azul profundo + magenta + ámbar de faroles sobre asfalto mojado con reflejo (`mirror`) y halo suave (*bloom*).
  - *Cámara / proyección:* contraste entre ciudad densa (`downtown`) y puente abierto (`bridge`) con torres iluminadas.
  - *Mecánica clave / feel:* adelantamientos cerrados entre filas dobles más frecuentes (`twoCarChance: 0.55`).
  - *HUD:* limpio, translúcido y con acentos de neón sin tapar reflejos del camino.
  - *Audio / música:* **house** de club a 128 BPM con bombo 4×4, clap y piano/acordes limpios.
- **Fuentes verificadas:**
  - https://en.wikipedia.org/wiki/Burnout_(video_game)
  - https://en.wikipedia.org/wiki/Gran_Turismo_3:_A-Spec
  - https://en.wikipedia.org/wiki/Project_Gotham_Racing

---

### 14. `2003 · CALLE` (`street`)
- **En `classic-racing`:** carrera nocturna por avenida, puerto y autopista elevada (`STREET_ROAD`: `strip`, `harbor`, `flyover`), mecánica de **roces que cargan nitro** (3 celdas → `¡NITRO! +3`), `+1 vida`, música **night breaks** (`STREET_TUNE`, 116 BPM). Meta: 20 adelantamientos.
- **Referencia real:** ***Need for Speed: Underground*** (EA Black Box, 2003). Redefinió las carreras callejeras nocturnas con cultura tuner, neón, asfalto mojado y énfasis en **nitro / near-miss**.
- **Qué rescatar:**
  - *Visual / paleta / horizonte:* noche urbana estilizada con carteles, luces de puerto y autopistas elevadas.
  - *Cámara / proyección:* velocidad media-alta con tráfico denso (`twoCarChance: 0.58`) que hace emocionante pasar cerca.
  - *Mecánica clave / feel:* bucle de riesgo/recompensa inmediato: pasar rozando (`near: 0.42`) llena 1 de 3 celdas y la tercera dispara el **nitro** automático (`boost: 1.6 s`).
  - *HUD:* 3 celdas claras de nitro + feedback rápido (`¡CERCA! +1`, `¡NITRO! +3`).
  - *Audio / música:* **breaks nocturnos** pesados a ~116 BPM con sub-bajo marcado.
- **Fuente verificada:** https://en.wikipedia.org/wiki/Need_for_Speed:_Underground

---

### 15. `2025 · HD` (`modern-hd`)
- **En `classic-racing`:** costa dorada al amanecer/atardecer (`GOLDEN_THEME`: `valley`, `coast`, `pines`, aerogeneradores, sol con `bloom: 0.13`, `mirror: 0.34`), máxima densidad de tráfico (`twoCarChance: 0.6`), música luminosa (`SUNRISE_TUNE`, 124 BPM). Meta: 24 adelantamientos.
- **Referencias reales:**
  - ***Horizon Chase*** (Aquiris, 2015): homenaje moderno directo a los clásicos arcade (*OutRun*, *Top Gear*), con paletas limpias y alto contraste.
  - ***Art of Rally*** (Funselektor, 2020): dirección de arte minimalista, luz dorada cálida y lectura instantánea del trazado.
  - ***Forza Horizon 5*** (Playground Games, 2021) y ***Gran Turismo 7*** (Polyphony Digital, 2022): estándar visual contemporáneo de luz atmosférica, sol bajo, niebla dorada y reflejos sutiles.
- **Qué rescatar:**
  - *Visual / paleta / horizonte:* degradado cielo azul → durazno → oro, sol bajo con halo suave, capas de montañas y vegetación cálida que unifican toda la escena.
  - *Cámara / proyección:* profundidad atmosférica larga (`haze: 150`) y sensación de cierre épico de todo el recorrido histórico.
  - *Mecánica clave / feel:* velocidad fluida y exigente (330) con curvas largas para cerrar la carrera clásica con ritmo celebratorio.
  - *HUD:* mínimo, elegante y traslúcido, dejando lucir el paisaje dorado.
  - *Audio / música:* electrónica melódica luminosa de amanecer a 124 BPM con pads amplios y arpegio cristalino.
- **Fuentes verificadas:**
  - https://en.wikipedia.org/wiki/Horizon_Chase
  - https://en.wikipedia.org/wiki/Art_of_Rally
  - https://en.wikipedia.org/wiki/Forza_Horizon_5
  - https://en.wikipedia.org/wiki/Gran_Turismo_7

---

## Notas sobre verificación de enlaces

- Los **29 enlaces de Wikipedia** incluidos fueron comprobados por `HTTP HEAD` el 27-12-2026 y respondieron `HTTP 200` (incluida la corrección de mayúscula en `Art_of_Rally`).
- No se modificó ningún archivo de `classic-racing`.
