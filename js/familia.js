// ============================================================
// FAMILIA JHATS — carrusel circular 3D con capturas de clientes
// Port a JavaScript puro del componente CircularCarousel (React Bits),
// preset "cylinder". Al hacer clic en una captura se abre el visor.
// ============================================================

// Capturas (carpeta assets/images/rezeñas). Agregá o quitá líneas aquí.
const FAMILIA = [
  { src: 'assets/images/rezeñas/1.jpeg', alt: 'Historia de un cliente de JHATS 1' },
  { src: 'assets/images/rezeñas/2.jpeg', alt: 'Historia de un cliente de JHATS 2' },
  { src: 'assets/images/rezeñas/3.jpeg', alt: 'Historia de un cliente de JHATS 3' },
  { src: 'assets/images/rezeñas/4.jpeg', alt: 'Historia de un cliente de JHATS 4' },
  { src: 'assets/images/rezeñas/5.jpeg', alt: 'Historia de un cliente de JHATS 5' },
  { src: 'assets/images/rezeñas/6.jpeg', alt: 'Historia de un cliente de JHATS 6' },
  { src: 'assets/images/rezeñas/7.jpeg', alt: 'Historia de un cliente de JHATS 7' },
  { src: 'assets/images/rezeñas/8.jpeg', alt: 'Historia de un cliente de JHATS 8' },
];

// Ajustes del carrusel (mismos nombres que en el componente original)
const FAMILIA_OPCIONES = {
  intro: 'rise',        // 'rise' | 'none'
  cardWidth: 250,
  aspectRatio: 738 / 1285,   // proporción de las capturas ya recortadas
  speed: 14,
  gap: 60,
  tilt: -5,
  curve: 0.15,         // 0 = tarjetas planas, 1 = cilindro completo
  perspective: 2500,
  autoplay: 'drift',    // 'drift' | 'step' | 'off'
  interval: 3,
  direction: 'left',
  momentum: 0.6,
  snap: true,
  pauseOnHover: true,
  focusOnClick: true,
  draggable: true,
  parallax: 0.3,
  stretch: 0.5,
  depthFade: 0.55,
  innerShade: 0.6,
  cornerRadius: 12,
};

(function () {
  'use strict';

  const TILES = 8;
  const OVERLAP = 2.5;
  const DRAG_THRESHOLD = 5;
  const SPRING = 118;
  const SETTLE_SPEED = 9;
  const TO_RAD = Math.PI / 180;
  const INTRO_LENGTH = { rise: 1400, none: 0 };

  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const wrap = d => ((((d + 180) % 360) + 360) % 360) - 180;
  const easeOutQuint = t => 1 - Math.pow(1 - t, 5);

  const rotateX = (p, deg) => {
    const r = deg * TO_RAD, c = Math.cos(r), s = Math.sin(r);
    return [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c];
  };
  const rotateY = (p, deg) => {
    const r = deg * TO_RAD, c = Math.cos(r), s = Math.sin(r);
    return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c];
  };

  function crearCarrusel(root, items, o, onItemClick) {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const count = items.length;
    const step = 360 / count;
    const cardW = Math.max(40, o.cardWidth);
    const cardH = cardW / clamp(o.aspectRatio, 0.2, 5);
    const along = cardW;
    const curveValue = clamp(o.curve, 0, 1);

    // radio del cilindro
    const n = Math.max(count, 3);
    const pitch = along + o.gap;
    const chord = pitch / (2 * Math.sin(Math.PI / n));
    const arc = (n * pitch) / (2 * Math.PI);
    const radius = Math.max(chord + (arc - chord) * curveValue, along * 0.6);

    // tiras verticales que curvan cada tarjeta
    const total = curveValue > 0.001 ? TILES : 1;
    const length = along / total;
    const bend = curveValue > 0.001 ? radius / curveValue : 0;
    const tiles = Array.from({ length: total }, (_, index) => {
      const start = index * length - (index > 0 ? OVERLAP / 2 : 0);
      const end = (index + 1) * length + (index < total - 1 ? OVERLAP / 2 : 0);
      const center = (start + end) / 2 - along / 2;
      const alpha = bend ? center / bend : 0;
      const shift = bend ? bend * Math.sin(alpha) : center;
      const sink = bend ? bend * (1 - Math.cos(alpha)) : 0;
      const turn = (alpha * 180) / Math.PI;
      return { index, total, start, end, size: end - start, move: `translate3d(${shift}px, 0px, ${-sink}px) rotateY(${turn}deg)` };
    });

    const s = {
      count, step, radius, tilt: o.tilt, perspective: o.perspective, cardW, cardH,
      intro: reduced ? 'none' : (o.intro in INTRO_LENGTH ? o.intro : 'rise'),
      autoplay: reduced ? 'off' : o.autoplay,
      speed: o.speed, interval: Math.max(0.5, o.interval),
      draggable: o.draggable, momentum: clamp(o.momentum, 0, 1), snap: o.snap, pauseOnHover: o.pauseOnHover,
      parallax: reduced ? 0 : clamp(o.parallax, 0, 1),
      stretch: reduced ? 0 : clamp(o.stretch, 0, 1),
      depthFade: clamp(o.depthFade, 0, 1),
    };

    // ---------- DOM ----------
    root.classList.add('circular-carousel');
    root.style.setProperty('--cc-radius', `${Math.max(0, o.cornerRadius)}px`);
    root.style.setProperty('--cc-inner', (1 - clamp(o.innerShade, 0, 1)).toFixed(3));
    root.setAttribute('role', 'region');
    root.setAttribute('aria-roledescription', 'carrusel');
    root.setAttribute('aria-label', 'Historias de clientes de JHATS');
    root.tabIndex = 0;
    if (s.draggable) root.setAttribute('data-draggable', '');

    const view = document.createElement('div'); view.className = 'circular-carousel__view';
    const stage = document.createElement('div'); stage.className = 'circular-carousel__stage';
    const camera = document.createElement('div'); camera.className = 'circular-carousel__camera';
    const ring = document.createElement('div'); ring.className = 'circular-carousel__ring';
    camera.appendChild(ring); stage.appendChild(camera); view.appendChild(stage); root.appendChild(view);

    const rad = 'var(--cc-radius)';
    const crearTira = (item, tile, back) => {
      const strip = back ? tile.total - 1 - tile.index : tile.index;
      const first = strip === 0;
      const last = strip === tile.total - 1;
      const offset = back ? along - tile.end : tile.start;

      const el = document.createElement('div');
      el.className = 'circular-carousel__tile';
      el.setAttribute('aria-hidden', 'true');
      Object.assign(el.style, {
        left: `${-tile.size / 2}px`, top: `${-cardH / 2}px`, width: `${tile.size}px`, height: `${cardH}px`,
        transform: tile.move + (back ? ' rotateY(180deg)' : ''),
      });

      const frame = document.createElement('div');
      frame.className = 'circular-carousel__frame';
      frame.style.height = `${cardH}px`;
      frame.style.borderRadius = `${first ? rad : 0} ${last ? rad : 0} ${last ? rad : 0} ${first ? rad : 0}`;

      const img = document.createElement('img');
      img.className = 'circular-carousel__photo';
      img.src = item.src; img.alt = ''; img.draggable = false; img.decoding = 'async';
      Object.assign(img.style, { left: `${-offset}px`, top: '0px', width: `${cardW}px`, height: `${cardH}px` });
      frame.appendChild(img);

      if (back) { const inner = document.createElement('div'); inner.className = 'circular-carousel__inner'; frame.appendChild(inner); }
      const shade = document.createElement('div'); shade.className = 'circular-carousel__shade'; frame.appendChild(shade);
      el.appendChild(frame);
      return el;
    };

    const cards = items.map((item, index) => {
      const card = document.createElement('div');
      card.className = 'circular-carousel__card';
      card.setAttribute('data-cc-index', index);
      card.setAttribute('role', 'group');
      card.setAttribute('aria-roledescription', 'slide');
      card.setAttribute('aria-label', `${item.alt}, ${index + 1} de ${count}`);
      tiles.forEach(t => card.appendChild(crearTira(item, t, false)));
      tiles.forEach(t => card.appendChild(crearTira(item, t, true)));
      ring.appendChild(card);
      return card;
    });

    // ---------- estado ----------
    const state = {
      angle: 0, velocity: 0, target: null, dir: (o.direction === 'right' ? 1 : -1),
      press: null, drag: false, hover: false, pointer: { inside: false, x: 0, y: 0 },
      yaw: 0, pitch: 0, intro: null, introDone: false, holdUntil: 0, stepAt: 0,
      suppressClick: false, wheelTimer: 0, fit: 1, shift: 0, drop: 0, last: 0,
    };
    let raf = 0, visible = false, ready = false, precargado = false, vistaUnaVez = false;

    const nearest = angle => Math.round(angle / s.step) * s.step;

    const measure = () => {
      const rect = root.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const width = rect.width * 0.94;
      const height = rect.height * 0.92;
      const P = s.perspective;
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      const corners = [[-cardW / 2, -cardH / 2], [cardW / 2, -cardH / 2], [-cardW / 2, cardH / 2], [cardW / 2, cardH / 2]];
      for (let a = -180; a <= 180; a += 180 / 24) {
        for (const [cx, cy] of corners) {
          let p = rotateX(rotateY([cx, cy, radius], a), s.tilt);
          p = [p[0], p[1], p[2] - radius];
          if (p[2] >= P * 0.95) continue;
          const k = P / (P - p[2]);
          minX = Math.min(minX, p[0] * k); maxX = Math.max(maxX, p[0] * k);
          minY = Math.min(minY, p[1] * k); maxY = Math.max(maxY, p[1] * k);
        }
      }
      const spanX = Math.max(maxX - minX, 1);
      const spanY = Math.max(maxY - minY, 1);
      const fit = Math.min(1, width / spanX, height / spanY);
      state.fit = fit;
      state.shift = -((minY + maxY) / 2) * fit;
      state.drop = (rect.height / fit) * 0.55 + cardH;
      stage.style.perspective = `${P}px`;
      stage.style.transform = `translate3d(0, ${state.shift}px, 0) scale(${fit})`;
    };

    const introCard = (elapsed, landing) => {
      if (!state.intro) return 0;
      const reach = Math.abs(wrap(landing + state.angle));
      const delay = (reach / 180) * 480;
      const p = easeOutQuint(clamp((elapsed - delay) / 900, 0, 1));
      return (1 - p) * state.drop;
    };

    const advance = (dt, now) => {
      if (!state.introDone && ready) {
        if (!state.intro) {
          if (s.intro === 'none') state.introDone = true;
          else state.intro = { start: now };
        }
        if (state.intro && now - state.intro.start >= INTRO_LENGTH.rise) { state.intro = null; state.introDone = true; }
      }

      const paused = (s.pauseOnHover && state.hover) || state.drag || now < state.holdUntil;
      const cruise = s.autoplay === 'drift' && !paused && !state.intro ? s.speed * state.dir : 0;
      let busy = Boolean(state.intro) || state.drag;

      if (state.drag || state.intro) {
        state.velocity = state.drag ? state.velocity : 0;
      } else if (state.target !== null) {
        let remaining = dt;
        const damping = 2 * Math.sqrt(SPRING);
        while (remaining > 0) {
          const h = Math.min(remaining, 1 / 240);
          const accel = SPRING * (state.target - state.angle) - damping * state.velocity;
          state.velocity += accel * h;
          state.angle += state.velocity * h;
          remaining -= h;
        }
        if (Math.abs(state.target - state.angle) < 0.004 && Math.abs(state.velocity) < 0.03) {
          state.angle = state.target; state.velocity = 0; state.target = null;
        }
        busy = true;
      } else {
        const tau = 0.18 + s.momentum * 1.5;
        state.velocity += (cruise - state.velocity) * (1 - Math.exp(-dt / tau));
        state.angle += state.velocity * dt;
        if (cruise === 0 && s.snap && Math.abs(state.velocity) < SETTLE_SPEED) state.target = nearest(state.angle);
        busy = busy || cruise !== 0 || Math.abs(state.velocity) > 0.01 || state.target !== null;
      }

      if (s.autoplay === 'step' && !paused && !state.intro && state.introDone) {
        if (!state.stepAt) state.stepAt = now + s.interval * 1000;
        if (now >= state.stepAt) {
          state.target = (state.target ?? nearest(state.angle)) + s.step * state.dir;
          state.stepAt = now + s.interval * 1000;
        }
        busy = true;
      } else {
        state.stepAt = 0;
      }

      if (now < state.holdUntil) busy = true;

      const ease = 1 - Math.exp(-dt / 0.35);
      const aimYaw = state.pointer.inside ? state.pointer.x * s.parallax * 9 : 0;
      const aimPitch = state.pointer.inside ? -state.pointer.y * s.parallax * 6 : 0;
      state.yaw += (aimYaw - state.yaw) * ease;
      state.pitch += (aimPitch - state.pitch) * ease;
      if (Math.abs(aimYaw - state.yaw) > 0.01 || Math.abs(aimPitch - state.pitch) > 0.01) busy = true;
      return busy;
    };

    const render = now => {
      const elapsed = state.intro ? now - state.intro.start : 0;
      const swell = 1 + s.stretch * 0.12 * Math.min(1, Math.abs(state.velocity) / 420);
      const R = radius * swell;
      camera.style.transform = `translate3d(0, 0, ${-R}px) rotateX(${s.tilt + state.pitch}deg) rotateY(${state.yaw}deg)`;
      ring.style.transform = `rotateY(${state.angle}deg)`;
      for (let i = 0; i < count; i++) {
        const base = i * s.step;
        const lift = introCard(elapsed, base);
        let t = `rotateY(${base}deg) translateZ(${R}px)`;
        if (lift) t += ` translateY(${lift}px)`;
        cards[i].style.transform = t;
        const facing = Math.cos(wrap(base + state.angle) * TO_RAD);
        const fade = s.depthFade * Math.pow((1 - facing) / 2, 1.25);
        cards[i].style.setProperty('--cc-depth', fade.toFixed(3));
      }
    };

    const frame = now => {
      raf = 0;
      const dt = state.last ? Math.min((now - state.last) / 1000, 0.05) : 1 / 60;
      state.last = now;
      const busy = advance(dt, now);
      render(now);
      if (busy && visible && !document.hidden) raf = requestAnimationFrame(frame);
      else state.last = 0;
    };
    const wake = () => { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame); };

    const intentarListo = () => {
      if (ready || !precargado || !vistaUnaVez) return;
      ready = true;
      root.setAttribute('data-ready', '');
      state.introDone = false; state.intro = null;
      wake();
    };

    // ---------- observadores ----------
    new ResizeObserver(() => { measure(); wake(); }).observe(root);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) { vistaUnaVez = true; intentarListo(); wake(); }
      else { cancelAnimationFrame(raf); raf = 0; state.last = 0; }
    }, { threshold: 0.25 }).observe(root);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { cancelAnimationFrame(raf); raf = 0; state.last = 0; } else wake();
    });

    // precarga (máx. 2.4 s) antes de mostrar la intro
    const cargar = src => new Promise(res => {
      const im = new Image(); im.decoding = 'async';
      im.onload = () => (im.decode ? im.decode().then(res, res) : res());
      im.onerror = res; im.src = src;
    });
    Promise.race([Promise.all(items.map(i => cargar(i.src))), new Promise(res => setTimeout(res, 2400))])
      .then(() => { precargado = true; intentarListo(); });

    // ---------- interacción ----------
    const focusIndex = index => {
      let target = -index * s.step;
      target += 360 * Math.round((state.angle - target) / 360);
      state.target = target;
      state.holdUntil = performance.now() + 2800;
      wake();
    };
    const stepBy = delta => {
      const base = state.target ?? Math.round(state.angle / s.step) * s.step;
      state.target = base - delta * s.step;
      state.holdUntil = performance.now() + 2800;
      wake();
    };

    root.addEventListener('wheel', event => {
      if (!s.draggable) return;
      const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : 0;
      if (!delta) return;
      event.preventDefault();
      const perPixel = 180 / (Math.PI * radius * state.fit);
      state.target = null;
      state.angle -= delta * perPixel;
      state.velocity = -delta * perPixel * 30;
      state.holdUntil = performance.now() + 1600;
      clearTimeout(state.wheelTimer);
      state.wheelTimer = setTimeout(() => {
        if (s.snap) state.target = nearest(state.angle + state.velocity * 0.12);
        wake();
      }, 140);
      wake();
    }, { passive: false });

    root.addEventListener('pointerdown', e => {
      state.suppressClick = false;
      if (!s.draggable || e.button !== 0) return;
      state.press = { id: e.pointerId, x: e.clientX, y: e.clientY, angle: state.angle, moved: false, origin: 0, samples: [{ time: performance.now(), angle: state.angle }] };
    });

    root.addEventListener('pointermove', e => {
      if (e.pointerType === 'mouse') {
        state.pointer.inside = true;
        const rect = root.getBoundingClientRect();
        state.pointer.x = clamp(((e.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
        state.pointer.y = clamp(((e.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
      }
      const press = state.press;
      if (!press || press.id !== e.pointerId) { wake(); return; }
      const delta = e.clientX - press.x;
      const cross = e.clientY - press.y;
      if (!press.moved) {
        if (Math.abs(delta) < DRAG_THRESHOLD) return;
        if (Math.abs(cross) > Math.abs(delta) * 1.2 && e.pointerType !== 'mouse') { state.press = null; return; }
        press.moved = true; press.origin = delta;
        state.drag = true; state.target = null; state.velocity = 0;
        root.setAttribute('data-dragging', '');
        try { root.setPointerCapture(e.pointerId); } catch (_) { /* sin captura */ }
      }
      const perPixel = 180 / (Math.PI * radius * state.fit);
      state.angle = press.angle + (delta - press.origin) * perPixel;
      const now = performance.now();
      press.samples.push({ time: now, angle: state.angle });
      while (press.samples.length > 2 && now - press.samples[0].time > 110) press.samples.shift();
      wake();
    });

    const soltar = e => {
      const press = state.press;
      if (!press || press.id !== e.pointerId) return;
      state.press = null;
      if (!press.moved) return;
      state.drag = false;
      root.removeAttribute('data-dragging');
      state.suppressClick = true;
      const first = press.samples[0], last = press.samples[press.samples.length - 1];
      const span = (last.time - first.time) / 1000;
      const velocity = span > 0.008 ? clamp((last.angle - first.angle) / span, -1400, 1400) : 0;
      state.velocity = velocity;
      if (Math.abs(velocity) > 60) state.dir = Math.sign(velocity);
      const coasting = s.autoplay === 'drift' && !(s.pauseOnHover && state.hover && e.pointerType === 'mouse');
      if (s.snap && !coasting) {
        const tau = 0.18 + s.momentum * 1.5;
        state.target = Math.round((state.angle + velocity * tau * 0.55) / s.step) * s.step;
      }
      wake();
    };
    root.addEventListener('pointerup', soltar);
    root.addEventListener('pointercancel', soltar);
    root.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { state.hover = true; wake(); } });
    root.addEventListener('pointerleave', e => {
      if (e.pointerType === 'mouse') { state.hover = false; state.pointer.inside = false; }
      wake();
    });

    root.addEventListener('click', e => {
      if (state.suppressClick) { state.suppressClick = false; return; }
      const card = e.target.closest && e.target.closest('[data-cc-index]');
      if (!card) return;
      const index = Number(card.getAttribute('data-cc-index'));
      if (o.focusOnClick) focusIndex(index);
      if (onItemClick) onItemClick(index);
    });

    root.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') stepBy(1);
      else if (e.key === 'ArrowLeft') stepBy(-1);
      else if (e.key === 'Home') focusIndex(0);
      else if (e.key === 'End') focusIndex(count - 1);
      else return;
      e.preventDefault();
    });

    measure();
    render(performance.now());
    return { focusIndex };
  }

  // ---------- visor de la captura (modal) ----------
  let indiceVisor = 0;
  const visorImg = () => document.getElementById('familia-visor-img');

  function mostrarEnVisor(i) {
    indiceVisor = ((i % FAMILIA.length) + FAMILIA.length) % FAMILIA.length;
    const img = visorImg();
    img.src = FAMILIA[indiceVisor].src;
    img.alt = FAMILIA[indiceVisor].alt;
    const c = document.getElementById('familia-visor-contador');
    if (c) c.textContent = `${indiceVisor + 1} / ${FAMILIA.length}`;
  }

  window.cerrarFamilia = function () { cerrarOverlay('familiaOverlay'); };

  document.addEventListener('DOMContentLoaded', () => {
    const cont = document.getElementById('familia-carrusel');
    if (!cont || !FAMILIA.length) return;

    const api = crearCarrusel(cont, FAMILIA, FAMILIA_OPCIONES, index => {
      mostrarEnVisor(index);
      abrirOverlay('familiaOverlay');
    });

    const overlay = document.getElementById('familiaOverlay');
    const prev = document.getElementById('familia-prev');
    const next = document.getElementById('familia-next');
    if (prev) prev.addEventListener('click', () => { mostrarEnVisor(indiceVisor - 1); api.focusIndex(indiceVisor); });
    if (next) next.addEventListener('click', () => { mostrarEnVisor(indiceVisor + 1); api.focusIndex(indiceVisor); });

    document.addEventListener('keydown', e => {
      if (!overlay || !overlay.classList.contains('visible')) return;
      if (e.key === 'Escape') window.cerrarFamilia();
      else if (e.key === 'ArrowLeft') { mostrarEnVisor(indiceVisor - 1); api.focusIndex(indiceVisor); }
      else if (e.key === 'ArrowRight') { mostrarEnVisor(indiceVisor + 1); api.focusIndex(indiceVisor); }
    });
  });
})();
