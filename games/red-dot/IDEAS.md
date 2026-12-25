# Ideas pendientes — Red Dot

Ideas y feedback recopilados para futuras versiones (sin implementar todavía).

## Feedback de Deibby (2026-12-18, tras `v0.4.0`)

- **Perder vida al caerse:** hoy el gato solo pierde altura al fallar un salto o resbalar en el Capítulo 2 (`assets/world.mjs`). Opciones a evaluar:
  - Restar energía/interés al caer desde alto o resbalar en Cap. 2 (p. ej. `-12`), manteniendo la barra actual.
  - O bien agregar **3 corazones/vidas** solo en Cap. 2 (o modo difícil), verificando que siga pasando `verify.mjs` (torpe 100 % / muy torpe ≥ 60 %).
- **Recuperar vida comiendo Churu («Shuru»):** hoy las galletas (`treat`) ya curan `+20` de energía. Evaluar sumar o cambiar el premio del Cap. 2 por un **tubito de Churu** que recupere vida/energía fuerte (`+1` corazón o `+25` energía).
- **Perro malo blanco:** cambiar la paleta `DOGC` del mini-jefe perro en `assets/scene.mjs` de café/crema a **blanco** (pelaje blanco/marfil con sombra gris suave y collar que contraste con el fondo del living).

## Ideas de pajaritos meta (Gery, 2026-12-19)

- **Variedad de pajaritos por capítulo o nivel (inspirados en picaflores/colibríes artesanales):** además de la paloma azul (`v0.6.1`), sumar picaflores distintos como meta (p. ej. cabeza cobriza con cola dorada en abanico, azul cobalto con puntas blancas, esmeralda con cola tijera turquesa, y turquesa con garganta moteada dorada), flotando/aleteando rápido en el aire y escapando hacia arriba al llegar el gato.
- **Posible colección:** mostrar en el menú o resultado qué pajaritos ya lograste espantar/descubrir en cada capítulo.

## Progresión y coleccionables (Gery, 2026-12-20)

- **Juntar monedas (u otro coleccionable) para desbloquear contenido:** propuesta cerrada en conjunto (Gemini Neon + Astra + Opus, pendiente de feedback de Kari):
  - **Coleccionable:** 🐟 **Pescaditos dorados** (1 por nivel, en una repisa opcional/arriesgada). Lo recoge **el gato** (no el láser) y solo cuenta si termina el nivel. Si el gato pasa cerca, el pescadito lo tienta y desvía un poco su trayectoria.
  - **Reglas:** permanentes (no se gastan ni se farmean repitiendo el mismo nivel), sin bloquear la campaña principal y separados de los premios de Caos/Sigilo.
  - **Desbloqueos por capítulo (8 niveles):** **3/8** abre una puerta misteriosa visible en el mapa (`🐟 0/3`) con un nivel secreto y un enemigo nuevo (como adelanto); **6/8** apariencia especial para el gato; **8/8** trofeo de capítulo y láser dorado *(nota de Kari, 20-12: los de 3 y 6 le gustaron, pero el láser dorado podría no notarse en las paredes — darle otra vuelta; y definir si los niveles secretos mantienen la misma lógica o son minijuegos distintos)*.
  - **Nota técnica simple:** reutilizar la lógica de la galleta (`fish: {ledge: id}` por nivel), guardar los obtenidos en `localStorage` y sumar el Cap. 3 cuando se estabilice.
