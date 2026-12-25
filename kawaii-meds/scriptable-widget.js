const PWA_URL = 'https://ggerena.cl/kawaii-meds/';
const BLOCKS = [
  { id: 'b1', time: '08:00', label: 'Bloque 1 🌸' },
  { id: 'b2', time: '09:00', label: 'Bloque 2 ☀️' },
  { id: 'b3', time: '13:45', label: 'Bloque 3 🍓' },
  { id: 'b4', time: '22:30', label: 'Bloque 4 🌙' }
];

function getNextBlock() {
  const now = new Date();
  const mins = now.getHours() * 60 + now.getMinutes();
  for (const b of BLOCKS) {
    const [h, m] = b.time.split(':').map(Number);
    if (h * 60 + m >= mins - 30) return b;
  }
  return BLOCKS[0];
}

const next = getNextBlock();
const widget = new ListWidget();
const grad = new LinearGradient();
grad.colors = [new Color('#FFE5EC'), new Color('#FFF8F3')];
grad.locations = [0, 1];
widget.backgroundGradient = grad;
widget.url = `${PWA_URL}?bloque=${next.id}`;
widget.setPadding(14, 14, 14, 14);

const top = widget.addText('🐱 MochiMeds');
top.font = Font.boldRoundedSystemFont(14);
top.textColor = new Color('#4A3742');

widget.addSpacer(6);

const lbl = widget.addText(next.label);
lbl.font = Font.boldRoundedSystemFont(18);
lbl.textColor = new Color('#FB6F92');

const tm = widget.addText(`Próximo: ${next.time}`);
tm.font = Font.mediumRoundedSystemFont(13);
tm.textColor = new Color('#846C79');

widget.addSpacer();

const foot = widget.addText('¡Miau! Toca para marcar 🐾');
foot.font = Font.semiboldRoundedSystemFont(11);
foot.textColor = new Color('#40916C');

if (config.runsInWidget) {
  Script.setWidget(widget);
} else {
  widget.presentSmall();
}
Script.complete();
