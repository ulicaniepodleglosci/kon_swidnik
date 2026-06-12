/** Obsługa nakładek DOM: HUD, dialogi, komunikaty, ekrany start/koniec. */
export class UI {
  constructor() {
    this.el = {
      hud: document.getElementById('hud'),
      missionStep: document.getElementById('mission-step'),
      missionText: document.getElementById('mission-text'),
      clock: document.getElementById('clock'),
      items: document.getElementById('items'),
      prompt: document.getElementById('prompt'),
      toast: document.getElementById('toast'),
      dialog: document.getElementById('dialog'),
      dialogName: document.getElementById('dialog-name'),
      dialogText: document.getElementById('dialog-text'),
      startScreen: document.getElementById('start-screen'),
      startBtn: document.getElementById('start-btn'),
      endScreen: document.getElementById('end-screen'),
      endTime: document.getElementById('end-time'),
      restartBtn: document.getElementById('restart-btn'),
    };
    this._toastTimer = null;
    this._dialog = null;
    this.el.restartBtn.addEventListener('click', () => location.reload());
  }

  onStart(fn) {
    this.el.startBtn.addEventListener('click', fn, { once: true });
  }

  hideStart() {
    this.el.startScreen.classList.add('hidden');
    this.el.hud.classList.remove('hidden');
  }

  setMission(step, total, text) {
    this.el.missionStep.textContent = `Zadanie ${step}/${total}`;
    this.el.missionText.textContent = text;
  }

  setItems(text) {
    if (text) {
      this.el.items.textContent = text;
      this.el.items.classList.remove('hidden');
    } else {
      this.el.items.classList.add('hidden');
    }
  }

  setClock(seconds) {
    const m = String(Math.floor(seconds / 60)).padStart(2, '0');
    const s = String(Math.floor(seconds % 60)).padStart(2, '0');
    this.el.clock.textContent = `${m}:${s}`;
  }

  showToast(msg) {
    this.el.toast.textContent = msg;
    this.el.toast.classList.remove('hidden');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => this.el.toast.classList.add('hidden'), 2400);
  }

  showPrompt(text) {
    this.el.prompt.textContent = text;
    this.el.prompt.classList.remove('hidden');
  }

  hidePrompt() {
    this.el.prompt.classList.add('hidden');
  }

  get dialogOpen() {
    return this._dialog !== null;
  }

  startDialog(name, lines, onDone) {
    this._dialog = { lines, index: 0, onDone };
    this.el.dialogName.textContent = name;
    this.el.dialogText.textContent = lines[0];
    this.el.dialog.classList.remove('hidden');
    this.hidePrompt();
  }

  advanceDialog() {
    if (!this._dialog) return;
    this._dialog.index++;
    if (this._dialog.index >= this._dialog.lines.length) {
      const done = this._dialog.onDone;
      this._dialog = null;
      this.el.dialog.classList.add('hidden');
      if (done) done();
    } else {
      this.el.dialogText.textContent = this._dialog.lines[this._dialog.index];
    }
  }

  showEnd(timeText) {
    this.el.endTime.textContent = `Czas przygody: ${timeText}`;
    this.el.endScreen.classList.remove('hidden');
  }
}
