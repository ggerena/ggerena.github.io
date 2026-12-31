const isRunning = ({ phase, paused }) => (phase === 'play' || phase === 'crash') && !paused;

export function mountGameFocus({ canvas, langSel, state, tools }) {
  let byPointer = false;
  const toGame = () => canvas.focus({ preventScroll: true });
  const whenRunning = () => {
    if (isRunning(state)) toGame();
  };
  langSel.addEventListener('pointerdown', () => { byPointer = true; });
  langSel.addEventListener('keydown', () => { byPointer = false; });
  langSel.addEventListener('change', () => {
    if (byPointer) toGame();
    byPointer = false;
  });
  for (const tool of tools) {
    tool.addEventListener('click', (e) => {
      if (e.detail > 0) whenRunning();
    });
  }
  return whenRunning;
}
