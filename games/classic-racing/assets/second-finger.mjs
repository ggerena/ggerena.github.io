// Browsers send no click for a second finger, so a button that must work while steering listens for it here.
export function onSecondFinger(button, onTap) {
  let finger = null;
  button.addEventListener('pointerdown', (e) => {
    if (e.isPrimary === false) finger = e.pointerId;
  });
  button.addEventListener('pointercancel', (e) => {
    if (e.pointerId === finger) finger = null;
  });
  button.addEventListener('pointerup', (e) => {
    if (finger === null || e.pointerId !== finger) return;
    finger = null;
    onTap();
  });
}
