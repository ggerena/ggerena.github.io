# Guía rápida para instalar MichiMeds en iPhone

## 1. Instalar como app (PWA)
1. Abre **Safari** en el iPhone y entra a `https://ggerena.cl/kawaii-meds/`.
2. Toca el botón **Compartir** (cuadrado con flecha hacia arriba) y elige **Agregar a inicio**.
3. Abre **MichiMeds** desde el ícono nuevo en la pantalla de inicio (no desde Safari).

## 2. Cargar el horario privado (100 % local)
1. En MichiMeds, entra a la pestaña **Ajustes ⚙️**.
2. Pega el contenido de tu archivo privado `kawaii-meds-privado.json` en el cuadro **Importar / Respaldar** y toca **Importar JSON**.
3. Tus nombres y dosis quedan guardados únicamente en ese iPhone.

## 3. Recordatorios locales con re-aviso en iOS (Atajos + Recordatorios)
1. En la app **Recordatorios** del iPhone, crea una lista llamada **Mochi** (si usas iCloud desactivado para Recordatorios, queda 100 % local; usa títulos neutros como «Bloque 1 🌸» a las 08:00, «Bloque 2 ☀️» a las 09:00, «Bloque 3 🍓» a las 13:45 y «Bloque 4 🌙» a las 22:30, todos repetidos diariamente).
2. Para el **re-aviso automático** si no lo marcó a los 15 minutos:
   - Abre **Atajos → Automatización → + → Momento del día** (ej. `08:15`, todos los días, *Ejecutar de inmediato*).
   - Agrega la acción **Buscar recordatorios** donde *Lista es Mochi*, *Título es Bloque 1 🌸* y *No está completado*.
   - Agrega **Si** *Recordatorios tiene cualquier valor* → **Mostrar notificación** («🌸 Mochi te recuerda el Bloque 1») + **Abrir URL** `https://ggerena.cl/kawaii-meds/?bloque=b1`.
   - Repite para `09:15` (`b2`), `14:00` (`b3`) y `22:45` (`b4`).

## 4. Widget kawaii en pantalla de inicio (opcional, con Scriptable)
1. Instala la app gratuita **Scriptable** desde la App Store.
2. Crea un script nuevo llamado `MichiMeds` y pega el contenido de `scriptable-widget.js`.
3. En la pantalla de inicio del iPhone, mantén presionado → **+** → **Scriptable** (tamaño pequeño) → elige el script `MichiMeds`.
