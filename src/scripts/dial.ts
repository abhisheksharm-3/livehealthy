/**
 * <lh-dial>: a form-associated rotary input. Drag it, use the arrow keys, or reveal an exact number field.
 */

const START = 135;
const SWEEP = 270;
const RADIUS = 76;
const SVG_NS = 'http://www.w3.org/2000/svg';

const point = (deg: number, r: number) => ({
  x: 100 + r * Math.cos((deg * Math.PI) / 180),
  y: 100 + r * Math.sin((deg * Math.PI) / 180),
});

const arc = (to: number) => {
  const a = point(START, RADIUS);
  const b = point(to, RADIUS);
  return `M${a.x.toFixed(1)} ${a.y.toFixed(1)} A${RADIUS} ${RADIUS} 0 ${to - START > 180 ? 1 : 0} 1 ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
};

/** A rotary number input with min, max, step, unit, decimals and tick-every attributes. */
class LhDial extends HTMLElement {
  static formAssociated = true;
  private internals = this.attachInternals();
  private current = 0;
  private svg!: SVGSVGElement;
  private fill!: SVGPathElement;
  private knob!: SVGCircleElement;
  private readout!: SVGTextElement;
  private ticks: SVGLineElement[] = [];
  private exact!: HTMLInputElement;
  private dragging = false;

  private num(name: string, fallback: number) {
    const value = Number(this.getAttribute(name));
    return Number.isFinite(value) && this.hasAttribute(name) ? value : fallback;
  }

  get min() {
    return this.num('min', 0);
  }
  get max() {
    return this.num('max', 100);
  }
  get step() {
    return this.num('step', 1);
  }
  get decimals() {
    return this.num('decimals', 0);
  }
  get value() {
    return this.current;
  }
  set value(next: number) {
    const clamped = Math.min(this.max, Math.max(this.min, next));
    const snapped = Math.round((clamped - this.min) / this.step) * this.step + this.min;
    const value = Number(snapped.toFixed(this.decimals));
    if (value === this.current && this.svg) return;
    this.current = value;
    this.internals.setFormValue(String(value));
    this.render();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  connectedCallback() {
    if (this.svg) return;
    const label = this.getAttribute('label') ?? '';
    const unit = this.getAttribute('unit') ?? '';
    const id = `dial-${label.toLowerCase().replace(/[^a-z]+/g, '-')}`;
    this.innerHTML = `
      <span class="dial-label" id="${id}">${label}</span>
      <svg class="dial" viewBox="0 0 200 200" tabindex="0" role="slider" aria-labelledby="${id}"
        aria-valuemin="${this.min}" aria-valuemax="${this.max}">
        <g class="dial-ticks"></g>
        <path class="dial-track" d="${arc(START + SWEEP)}"></path>
        <path class="dial-fill"></path>
        <circle class="dial-knob" r="11"></circle>
        <text class="dial-value" x="100" y="106" text-anchor="middle"></text>
        <text class="dial-unit" x="100" y="132" text-anchor="middle">${unit}</text>
      </svg>
      <button type="button" class="dial-type">Type it</button>
      <label class="dial-exact" hidden>
        <span class="visually-hidden">${label}, exact value in ${unit}</span>
        <input type="number" inputmode="decimal" min="${this.min}" max="${this.max}" step="${this.step}" autocomplete="off">
        <span aria-hidden="true">${unit}</span>
      </label>`;
    this.svg = this.querySelector('svg')!;
    this.fill = this.querySelector('.dial-fill')!;
    this.knob = this.querySelector('.dial-knob')!;
    this.readout = this.querySelector('.dial-value')!;
    this.exact = this.querySelector('.dial-exact input')!;
    const tickGroup = this.querySelector('.dial-ticks')!;
    const every = this.num('tick-every', (this.max - this.min) / 10);
    for (let t = this.min; t <= this.max + 1e-9; t += every) {
      const angle = START + ((t - this.min) / (this.max - this.min)) * SWEEP;
      const a = point(angle, 90);
      const b = point(angle, 96);
      const line = document.createElementNS(SVG_NS, 'line');
      line.setAttribute('x1', a.x.toFixed(1));
      line.setAttribute('y1', a.y.toFixed(1));
      line.setAttribute('x2', b.x.toFixed(1));
      line.setAttribute('y2', b.y.toFixed(1));
      line.dataset['at'] = String(t);
      tickGroup.append(line);
      this.ticks.push(line);
    }
    this.bind();
    this.value = this.num('value', (this.min + this.max) / 2);
  }

  private bind() {
    this.svg.addEventListener('pointerdown', (e) => {
      this.svg.setPointerCapture(e.pointerId);
      this.dragging = true;
      this.fromPointer(e);
    });
    this.svg.addEventListener('pointermove', (e) => this.dragging && this.fromPointer(e));
    this.svg.addEventListener('pointerup', () => (this.dragging = false));
    this.svg.addEventListener('pointercancel', () => (this.dragging = false));
    this.svg.addEventListener('keydown', (e) => this.fromKey(e));
    this.querySelector('.dial-type')!.addEventListener('click', (e) => {
      (e.currentTarget as HTMLElement).hidden = true;
      this.exact.parentElement!.hidden = false;
      this.exact.value = String(this.current);
      this.exact.focus();
    });
    this.exact.addEventListener('input', () => {
      const typed = parseFloat(this.exact.value);
      if (Number.isFinite(typed)) this.value = typed;
    });
  }

  private fromPointer(e: PointerEvent) {
    const box = this.svg.getBoundingClientRect();
    let angle = (Math.atan2(e.clientY - box.top - box.height / 2, e.clientX - box.left - box.width / 2) * 180) / Math.PI;
    angle = (angle + 360) % 360;
    if (angle < START) angle += 360;
    if (angle > START + SWEEP) angle = angle > 450 ? START : START + SWEEP;
    this.value = this.min + ((angle - START) / SWEEP) * (this.max - this.min);
  }

  private fromKey(e: KeyboardEvent) {
    const big = (this.max - this.min) / 10;
    const moves: Record<string, number> = { ArrowUp: this.step, ArrowRight: this.step, ArrowDown: -this.step, ArrowLeft: -this.step, PageUp: big, PageDown: -big };
    if (e.key in moves) this.value = this.current + (moves[e.key] ?? 0);
    else if (e.key === 'Home') this.value = this.min;
    else if (e.key === 'End') this.value = this.max;
    else return;
    e.preventDefault();
  }

  private render() {
    if (!this.svg) return;
    const angle = START + ((this.current - this.min) / (this.max - this.min)) * SWEEP;
    const knob = point(angle, RADIUS);
    const text = this.current.toFixed(this.decimals);
    this.fill.setAttribute('d', arc(Math.max(START + 0.5, angle)));
    this.knob.setAttribute('cx', knob.x.toFixed(1));
    this.knob.setAttribute('cy', knob.y.toFixed(1));
    this.readout.textContent = text;
    this.svg.setAttribute('aria-valuenow', String(this.current));
    this.svg.setAttribute('aria-valuetext', `${text} ${this.getAttribute('unit') ?? ''}`);
    for (const tick of this.ticks) tick.classList.toggle('on', Number(tick.dataset['at']) <= this.current);
    if (document.activeElement !== this.exact) this.exact.value = text;
  }
}

customElements.define('lh-dial', LhDial);
