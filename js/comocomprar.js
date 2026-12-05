// ============================================================
// ¿CÓMO COMPRAR? — fusión de dos efectos de React Bits, en JavaScript puro:
//   · DepthText → texto 3D con profundidad que sigue el puntero (título y números)
//   · BlurText  → el texto aparece desenfocado, pieza por pieza, al entrar en pantalla
//
// Uso en el HTML:
//   <span data-depth-text="titulo">Texto</span>     (o "numero")
//   <h3  data-blur-text="titulo">Texto</h3>         (o "parrafo")
// Cualquier ajuste se puede sobreescribir con atributos data-* (ver las opciones abajo).
// ============================================================
(function () {
  'use strict';

  const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, min, max) => Math.min(Math.max(v, min), max);
  const num = (v, d) => (v !== undefined && v !== '' && Number.isFinite(Number(v)) ? Number(v) : d);

  // ------------------------------------------------------------
  // BlurText
  // ------------------------------------------------------------
  const BLUR_PRESETS = {
    titulo:  { por: 'chars', retraso: 38, paso: 0.3,  distancia: 22, blur: 8, direccion: 'top' },
    parrafo: { por: 'words', retraso: 48, paso: 0.32, distancia: 18, blur: 7, direccion: 'top' },
  };
  const EJES = { top: ['Y', -1], bottom: ['Y', 1], left: ['X', -1], right: ['X', 1] };

  function rangos(cantidad, desde) {
    const r = Array.from({ length: cantidad }, (_, i) => i);
    if (desde === 'end') return r.map(i => cantidad - 1 - i);
    if (desde === 'center') {
      const mid = (cantidad - 1) / 2;
      const off = cantidad % 2 === 0 ? 0.5 : 0;
      return r.map(i => Math.abs(i - mid) - off);
    }
    return r;
  }

  function iniciarBlurText(el) {
    const texto = el.textContent.replace(/\s+/g, ' ').trim();
    if (!texto) return;

    const d = el.dataset;
    const base = BLUR_PRESETS[d.blurText] || BLUR_PRESETS.parrafo;
    const por = d.blurPor === 'chars' || d.blurPor === 'words' ? d.blurPor : base.por;
    const [eje, signo] = EJES[d.blurDireccion] || EJES[base.direccion];
    const blur = Math.max(0, num(d.blurPx, base.blur));
    const dist = num(d.blurDistancia, base.distancia);
    const paso = Math.max(0.05, num(d.blurPaso, base.paso));
    const retraso = Math.max(0, num(d.blurRetraso, base.retraso));
    const desde = d.blurDesde || 'start';
    const tarjeta = el.closest('.paso');
    const posicion = tarjeta ? Array.prototype.indexOf.call(tarjeta.parentElement.children, tarjeta) : 0;
    const inicio = Math.max(0, num(d.blurInicio, 0)) + posicion * 140;

    // DOM: copia accesible + piezas decorativas
    el.textContent = '';
    el.classList.add('blur-text');
    const sr = document.createElement('span');
    sr.className = 'blur-text__sr';
    sr.textContent = texto;
    el.appendChild(sr);

    const piezas = [];
    texto.split(' ').forEach((palabra, w, todas) => {
      const grupo = document.createElement('span');
      grupo.className = 'blur-text__palabra';
      grupo.setAttribute('aria-hidden', 'true');
      if (por === 'words') {
        grupo.classList.add('blur-text__pieza');
        grupo.textContent = palabra;
        piezas.push(grupo);
      } else {
        Array.from(palabra).forEach(ch => {
          const p = document.createElement('span');
          p.className = 'blur-text__pieza';
          p.textContent = ch;
          grupo.appendChild(p);
          piezas.push(p);
        });
      }
      el.appendChild(grupo);
      if (w < todas.length - 1) el.appendChild(document.createTextNode(' '));
    });

    if (reducido) { piezas.forEach(p => p.classList.add('is-done')); return; }

    const orden = rangos(piezas.length, desde);
    const reproducir = () => {
      piezas.forEach((p, i) => {
        const anim = p.animate([
          { filter: `blur(${blur}px)`, opacity: 0, transform: `translate${eje}(${signo * dist}px)` },
          { filter: `blur(${blur / 2}px)`, opacity: 0.5, transform: `translate${eje}(${(-signo * dist) / 10}px)`, offset: 0.5 },
          { filter: 'blur(0px)', opacity: 1, transform: 'translate(0, 0)' },
        ], { duration: paso * 2 * 1000, delay: inicio + orden[i] * retraso, easing: 'cubic-bezier(0.33, 1, 0.68, 1)', fill: 'both' });
        anim.onfinish = () => { p.classList.add('is-done'); anim.cancel(); };
      });
    };

    if (!('IntersectionObserver' in window)) { reproducir(); return; }
    const obs = new IntersectionObserver(([entrada]) => {
      if (!entrada.isIntersecting) return;
      obs.disconnect();
      reproducir();
    }, { threshold: 0.1 });
    obs.observe(el);
  }

  // ------------------------------------------------------------
  // DepthText
  // ------------------------------------------------------------
  const MAX_LAYERS = 64;
  const INTRO_MS = 1200;
  const PUSH_STIFFNESS = 260;
  const PUSH_DAMPING = 17;
  const PRESS_EXTRA = 0.25;
  const FLOAT_EASE = 0.7;

  const DEPTH_PRESETS = {
    titulo: {
      layers: 28, depth: 1.6, face: '#ffffff', color: '#7a808a', tilt: 7.5, push: 0.5,
      orbit: 0.35, size: 'clamp(1.8rem, 7.5vw, 4.2rem)', weight: 800, spacing: '0.015em',
    },
    numero: {
      layers: 10, depth: 0.9, face: '#aeb4bb', color: '#3a4047', tilt: 12, push: 0,
      orbit: 0.3, size: '30px', weight: 800, spacing: '0em',
    },
  };

  const capaColor = (cara, fondo, i, total) => {
    const progreso = total <= 1 ? 1 : i / total;
    const suave = progreso * progreso;
    const mezcla = Math.round((1 - suave) * 72 + 4);
    return `color-mix(in srgb, color-mix(in srgb, ${cara} ${mezcla}%, ${fondo}) 92%, black)`;
  };

  const transformar = (rx, ry, lift = 0, roll = 0, sink = 0) => [
    lift ? `translateY(${lift.toFixed(2)}px)` : '',
    roll ? `rotateZ(${roll.toFixed(3)}deg)` : '',
    `rotateX(${rx.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg)`,
    sink ? `translateZ(${(-sink).toFixed(2)}px)` : '',
  ].filter(Boolean).join(' ');

  function iniciarDepthText(host) {
    const texto = host.textContent.trim();
    if (!texto) return;

    const d = host.dataset;
    const p = DEPTH_PRESETS[d.depthText] || DEPTH_PRESETS.titulo;
    const capas = clamp(Math.round(num(d.depthLayers, p.layers)), 2, MAX_LAYERS);
    const prof = clamp(num(d.depthDepth, p.depth), 0, 12);
    const cara = d.depthFace || p.face;
    const fondo = d.depthColor || p.color;
    const inclinacion = clamp(num(d.depthTilt, p.tilt), 0, 12);
    const empuje = clamp(num(d.depthPush, p.push), 0, 1);
    const velOrbita = clamp(num(d.depthOrbit, p.orbit), 0, 2);
    const seguir = d.depthTracking !== 'false';
    const autoOrbita = d.depthAutoorbit !== 'false';
    const conIntro = d.depthIntro !== 'false';
    const suavizado = 0.14;
    const extension = capas * prof;
    const base = { x: -inclinacion * 0.32, y: inclinacion * 0.42 };

    // ---- DOM ----
    host.textContent = '';
    host.classList.add('depth-text');
    host.style.setProperty('--depth-text-perspective', '900px');
    host.style.setProperty('--depth-text-font-size', d.depthSize || p.size);
    host.style.setProperty('--depth-text-font-weight', d.depthWeight || p.weight);
    host.style.setProperty('--depth-text-letter-spacing', d.depthSpacing || p.spacing);
    host.style.setProperty('--depth-text-face-color', cara);
    host.style.setProperty('--depth-text-shadow', `0 0.18em 0.32em color-mix(in srgb, ${fondo} 24%, rgba(0, 0, 0, 0.42))`);
    host.style.setProperty('--depth-text-face-shadow', '0 0.035em 0.07em rgba(0, 0, 0, 0.28)');

    const stage = document.createElement('span');
    stage.className = 'depth-text__stage';
    stage.style.transform = transformar(base.x, base.y);
    stage.style.setProperty('--depth-text-grow', conIntro && !reducido ? '0' : '1');

    for (let k = 0; k < capas; k++) {
      const indice = capas - k;
      const capa = document.createElement('span');
      capa.className = 'depth-text__layer' + (indice === capas ? ' depth-text__layer--back' : '');
      capa.setAttribute('aria-hidden', 'true');
      capa.style.color = capaColor(cara, fondo, indice, capas);
      capa.style.transform = `translateZ(calc(var(--depth-text-grow, 1) * ${(-indice * prof).toFixed(2)}px))`;
      capa.textContent = texto;
      stage.appendChild(capa);
    }
    const rostro = document.createElement('span');
    rostro.className = 'depth-text__face';
    rostro.textContent = texto;
    stage.appendChild(rostro);
    host.appendChild(stage);

    // ---- movimiento ----
    const puntero = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const puedeSeguir = seguir && puntero && !reducido;
    const escuchaHover = empuje > 0 && !reducido;

    const mov = { push: 0, velocity: 0 };
    const actual = { x: base.x, y: base.y };
    const meta = { x: base.x, y: base.y };
    let intro = conIntro && !reducido ? 0 : 1;
    let frame = 0, visible = false, activo = false, hover = false, presionado = false, ultimo = 0;
    let tam = host.offsetHeight;
    const t0 = performance.now();
    const hundimiento = () => clamp(mov.push, -0.25, 1);

    const aplicarGrow = () => {
      const g = intro >= 1 ? 1 : 1 - Math.pow(1 - intro, 3);
      const v = g * (1 - hundimiento());
      stage.style.setProperty('--depth-text-grow', v === 1 ? '1' : v.toFixed(4));
    };
    const aplicarTransform = () => {
      stage.style.transform = transformar(actual.x, actual.y, 0, 0, hundimiento() * extension);
    };

    if (reducido) {
      aplicarGrow(); aplicarTransform();
      return;
    }

    const parar = () => { if (frame) cancelAnimationFrame(frame); frame = 0; };

    const tick = now => {
      const delta = ultimo ? Math.min(now - ultimo, 50) : 16;
      ultimo = now;

      if (intro < 1) intro = Math.min(1, intro + delta / INTRO_MS);

      if ((!puedeSeguir || !activo) && autoOrbita) {
        const orbita = ((now - t0) / 1000) * velOrbita * Math.PI * 2;
        const cantidad = puedeSeguir ? 0.18 : 0.55;
        meta.x = base.x + Math.sin(orbita) * inclinacion * cantidad;
        meta.y = base.y + Math.cos(orbita * 0.85) * inclinacion * cantidad;
      }
      actual.x += (meta.x - actual.x) * suavizado;
      actual.y += (meta.y - actual.y) * suavizado;

      const objetivo = empuje > 0 && (hover || presionado) ? Math.min(1, empuje + (presionado ? PRESS_EXTRA : 0)) : 0;
      let resto = delta / 1000;
      while (resto > 0) {
        const paso = Math.min(resto, 1 / 120);
        mov.velocity += (PUSH_STIFFNESS * (objetivo - mov.push) - PUSH_DAMPING * mov.velocity) * paso;
        mov.push += mov.velocity * paso;
        resto -= paso;
      }
      const quieto = Math.abs(objetivo - mov.push) < 0.0005 && Math.abs(mov.velocity) < 0.002;
      if (quieto) { mov.push = objetivo; mov.velocity = 0; }

      aplicarGrow();
      aplicarTransform();

      const asentado = Math.abs(meta.x - actual.x) < 0.001 && Math.abs(meta.y - actual.y) < 0.001;
      if (!autoOrbita && asentado && quieto && intro >= 1) { frame = 0; return; }
      frame = requestAnimationFrame(tick);
    };
    const arrancar = () => {
      if (frame || !visible) return;
      ultimo = 0;
      frame = requestAnimationFrame(tick);
    };

    const alMover = e => {
      const r = host.getBoundingClientRect();
      if (!r.width || !r.height) return;
      activo = true;
      const x = clamp((e.clientX - (r.left + r.width / 2)) / (r.width * 0.8), -1, 1);
      const y = clamp((e.clientY - (r.top + r.height / 2)) / (r.height * 0.8), -1, 1);
      meta.x = base.x - y * inclinacion;
      meta.y = base.y + x * inclinacion;
      arrancar();
    };
    const alSalir = () => { activo = false; meta.x = base.x; meta.y = base.y; arrancar(); };

    if (puedeSeguir) {
      window.addEventListener('pointermove', alMover);
      window.addEventListener('pointerout', e => { if (!e.relatedTarget) alSalir(); });
      window.addEventListener('blur', alSalir);
    }
    if (escuchaHover) {
      const esRaton = e => e.pointerType === 'mouse' || e.pointerType === 'pen';
      host.addEventListener('pointerenter', e => { if (esRaton(e)) { hover = true; arrancar(); } });
      host.addEventListener('pointerleave', () => { hover = false; presionado = false; arrancar(); });
      host.addEventListener('pointerdown', () => { presionado = true; arrancar(); });
      host.addEventListener('pointerup', e => { presionado = false; if (!esRaton(e)) hover = false; arrancar(); });
      host.addEventListener('pointercancel', () => { hover = false; presionado = false; arrancar(); });
    }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entrada]) => {
        visible = entrada.isIntersecting;
        if (visible) arrancar(); else { parar(); ultimo = 0; }
      }).observe(host);
    } else { visible = true; }
    if ('ResizeObserver' in window) new ResizeObserver(() => { tam = host.offsetHeight; }).observe(host);

    aplicarGrow();
    aplicarTransform();
    arrancar();
  }

  // ------------------------------------------------------------
  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-depth-text]').forEach(iniciarDepthText);
    document.querySelectorAll('[data-blur-text]').forEach(iniciarBlurText);
  });
})();
