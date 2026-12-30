export class RadioDialogue {
  constructor() {
    this.node = document.createElement('section');
    this.node.id = 'radio-dialogue';
    this.node.className = 'radio-dialogue hidden';
    this.node.setAttribute('role', 'status');
    this.node.setAttribute('aria-live', 'polite');
    this.node.innerHTML = '<div class="radio-kicker">AEGIS TACTICAL NETWORK // INCOMING TRANSMISSION</div><div class="radio-speaker"></div><p class="radio-line"></p>';
    document.body.appendChild(this.node);
    this.timer = null;
    this.sequence = 0;
  }

  show(speaker, line, duration = 5600) {
    if (!speaker || !line) return;
    const sequence = ++this.sequence;
    this.node.querySelector('.radio-speaker').textContent = speaker;
    this.node.querySelector('.radio-line').textContent = '“' + line + '”';
    this.node.classList.remove('hidden');
    this.node.classList.remove('radio-enter');
    void this.node.offsetWidth;
    this.node.classList.add('radio-enter');
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      if (this.sequence === sequence) this.node.classList.add('hidden');
    }, duration);
  }

  clear() {
    ++this.sequence;
    clearTimeout(this.timer);
    this.node.classList.add('hidden');
  }
}
