import {drawFirstHole} from './first-hole-art.js?v=ux-r451290r1';

// The first-hole illustration looks from the white tee towards the centre of the green.
const COVER_BEARING = 145.9216;
const FRAME_MS = 60;
const LEFT = 250, TOP = 380, WIDTH = 140, HEIGHT = 80;
const SCALE = 2;

function windOnCover(weather) {
  const mph = weather?.windMph ?? weather?.mph;
  if (!Number.isFinite(mph) || mph < 0) return null;
  if (mph === 0) return {mph:0, across:0};
  if (!Number.isFinite(weather.deg)) return null;
  // Forecast bearings name the direction the wind comes from.
  const towards = (weather.deg + 180 - COVER_BEARING) * Math.PI / 180;
  return {mph, across:Math.sin(towards)};
}

if (globalThis.customElements && !customElements.get('first-hole-motion')) {
  class FirstHoleMotion extends HTMLElement {
    connectedCallback() {
      this.canvas = document.createElement('canvas');
      this.canvas.width = WIDTH * SCALE;
      this.canvas.height = HEIGHT * SCALE;
      this.replaceChildren(this.canvas);
      this.ctx = this.canvas.getContext('2d');
      if (!this.ctx) return;
      this.ctx.setTransform(SCALE, 0, 0, SCALE, -LEFT * SCALE, -TOP * SCALE);

      this.motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.refresh = () => this.updateDrawing();
      this.motionPreference.addEventListener('change', this.refresh);
      document.addEventListener('visibilitychange', this.refresh);
      this.inView = !globalThis.IntersectionObserver;
      if (globalThis.IntersectionObserver) {
        this.observer = new IntersectionObserver(([entry]) => {
          this.inView = entry.isIntersecting;
          this.updateDrawing();
        });
        this.observer.observe(this);
      }
      this.updateDrawing();
    }

    disconnectedCallback() {
      clearTimeout(this.timer);
      this.observer?.disconnect();
      if (this.refresh) {
        this.motionPreference.removeEventListener('change', this.refresh);
        document.removeEventListener('visibilitychange', this.refresh);
      }
      if (this.patch) this.patch.onload = this.patch.onerror = null;
      this.patch = null;
      this.ctx = null;
    }

    setConditions(weather, sky) {
      // A weather refresh can retry an image missed while the phone was offline.
      if (this.patch?.complete && !this.patch.naturalWidth) this.patch = null;
      this.wind = windOnCover(weather);
      this.wet = sky === 'rain';
      this.updateDrawing();
    }

    updateDrawing() {
      clearTimeout(this.timer);
      if (!this.ctx || !this.isConnected) return;
      this.ctx.clearRect(LEFT, TOP, WIDTH, HEIGHT);
      if (!this.inView || document.hidden || this.motionPreference.matches || (!this.wind && !this.wet)) return;

      if (this.wind && !this.patch) {
        this.patch = new Image();
        this.patch.onload = this.refresh;
        this.patch.src = new URL('./covers/hole-01-flag-backdrop.png', import.meta.url).href;
      }
      const wind = this.patch?.complete && this.patch.naturalWidth ? this.wind : null;
      if (!wind && !this.wet) return;
      drawFirstHole(this.ctx, this.patch, performance.now() / 1000, wind, this.wet);
      if (this.wet || wind?.mph > 0) this.timer = setTimeout(this.refresh, FRAME_MS);
    }
  }

  customElements.define('first-hole-motion', FirstHoleMotion);
}
