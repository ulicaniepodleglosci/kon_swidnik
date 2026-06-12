const keys = new Set();
const pressed = new Set();

const PREVENT = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

export function initInput() {
  window.addEventListener('keydown', (e) => {
    if (PREVENT.has(e.code)) e.preventDefault();
    if (!e.repeat) pressed.add(e.code);
    keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());
}

export function isDown(...codes) {
  return codes.some((c) => keys.has(c));
}

/** Zwraca true tylko raz na wciśnięcie (zużywa zdarzenie). */
export function consumePress(...codes) {
  for (const c of codes) {
    if (pressed.has(c)) {
      pressed.delete(c);
      return true;
    }
  }
  return false;
}

/** Czyści jednorazowe wciśnięcia — wywoływane na końcu każdej klatki. */
export function endFrame() {
  pressed.clear();
}
