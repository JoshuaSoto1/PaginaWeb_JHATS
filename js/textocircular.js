// ============================================================
// TEXTO CIRCULAR — anillo de texto que gira (CircularText de React Bits)
// Port a JavaScript puro: la librería `motion` se reemplazó por resortes propios.
//
// Uso:
//   <span class="circular-text" data-circular-text="¿QUIÉNES SOMOS? • " data-circular-label="¿Quiénes somos?">
//     <img ...>   ← (opcional) lo que quede dentro va al centro del anillo
//   </span>
// El tamaño y la fuente se definen en css/textocircular.css (--ct-size, --ct-font).
// Opciones por atributo: data-ct-duration, data-ct-hover, data-ct-direction, data-ct-repeat,
//                        data-ct-tilt, data-ct-hover-tilt, data-ct-drag, data-ct-ring, data-ct-start
// ============================================================
(function () {
  'use strict';

  const HOVER_SPEED = { slowDown: 0.5, speedUp: 4, pause: 0, goBonkers: 20 };
  const MAX_FLING = 1440;
  const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const num = (v, d) => (v !== undefined && v !== '' && Number.isFinite(Number(v)) ? Number(v) : d);

  // Resorte amortiguado (equivalente a useSpring de motion)
  class Resorte {
    constructor(valor, rigidez, amortiguacion) {
      this.x = valor; this.v = 0; this.meta = valor; this.k = rigidez; this.c = amortiguacion;
    }
    set(meta) { this.meta = meta; }
    paso(dt) {
      let resto = dt;
      while (resto > 0) {
        const h = Math.min(resto, 1 / 120);
        this.v += (this.k * (this.meta - this.x) - this.c * this.v) * h;
        this.x += this.v * h;
        resto -= h;
      }
    }
  }

  function iniciar(host) {
    const d = host.dataset;
    const texto = d.circularText || '';
    if (!texto) return;
    const etiqueta = d.circularLabel || texto.replace(/[•·]/g, '').replace(/\s+/g, ' ').trim();

    const duracion = num(d.ctDuration, 20);
    const alPasar = Object.prototype.hasOwnProperty.call(HOVER_SPEED, d.ctHover) ? d.ctHover : 'speedUp';
    const giro = d.ctDirection === 'counterclockwise' ? -1 : 1;
    const repetir = Math.max(1, Math.round(num(d.ctRepeat, 1)));
    const inclinacion = num(d.ctTilt, 0);
    const inclinacionHover = num(d.ctHoverTilt, 0);
    const arrastrable = d.ctDrag !== 'false';
    const conAnillo = d.ctRing === 'true';
    const anguloInicial = num(d.ctStart, 0);

    // ---- DOM ----
    const hijos = Array.from(host.childNodes);
    host.textContent = '';

    const tilt = document.createElement('span'); tilt.className = 'circular-text__tilt';
    const plano = document.createElement('span'); plano.className = 'circular-text__plane';
    if (inclinacion) plano.style.transform = `rotateX(${inclinacion}deg)`;
    const linea = document.createElement('span'); linea.className = 'circular-text__line';
    linea.style.opacity = conAnillo ? '1' : '0';
    const anillo = document.createElement('span');
    anillo.className = 'circular-text__ring';
    anillo.setAttribute('role', 'img');
    anillo.setAttribute('aria-label', etiqueta);

    const glifos = Array.from(texto);
    const letras = Array.from({ length: repetir }, () => glifos).flat();
    const angulos = letras.map((_, i) => anguloInicial + (360 / letras.length) * i);
    const spans = letras.map(l => {
      const cont = document.createElement('span');
      cont.className = 'circular-text__letter';
      cont.setAttribute('aria-hidden', 'true');
      const g = document.createElement('span');
      g.textContent = l;
      cont.appendChild(g);
      anillo.appendChild(cont);
      return cont;
    });

    plano.append(linea, anillo);
    tilt.appendChild(plano);
    if (hijos.some(n => n.nodeType === 1 || (n.nodeType === 3 && n.textContent.trim()))) {
      const centro = document.createElement('span');
      centro.className = 'circular-text__center';
      hijos.forEach(n => centro.appendChild(n));
      tilt.appendChild(centro);
    }
    host.appendChild(tilt);

    // Entrada: las letras arrancan apiladas y se abren en abanico hasta su posición
    const abanico = () => {
      if (reducido) { spans.forEach((s, i) => { s.style.transform = `rotate(${angulos[i]}deg)`; }); return; }
      spans.forEach((s, i) => {
        s.style.transition = `transform 1.2s cubic-bezier(.2,.8,.2,1) ${i * 24}ms`;
        s.style.transform = `rotate(${angulos[i]}deg)`;
      });
      setTimeout(() => spans.forEach(s => { s.style.transition = ''; }), 1200 + letras.length * 24 + 100);
    };
    spans.forEach(s => { s.style.transform = reducido ? '' : 'rotate(0deg)'; });
    if (reducido) abanico();

    // ---- movimiento ----
    const rotacion = { v: 0 };
    const velocidad = new Resorte(1, 60, 18);
    const escala = new Resorte(1, 300, 20);
    const tiltX = new Resorte(0, 150, 18);
    const tiltY = new Resorte(0, 150, 18);
    const st = { dragging: false, hovering: false, fling: 0, angle: null, travel: 0, samples: [] };
    const crucero = duracion > 0 && !reducido ? (360 / duracion) * giro : 0;

    const aplicar = () => {
      anillo.style.transform = `rotate(${rotacion.v.toFixed(3)}deg)`;
      tilt.style.transform = `rotateX(${tiltX.x.toFixed(3)}deg) rotateY(${tiltY.x.toFixed(3)}deg) scale(${escala.x.toFixed(4)})`;
    };
    aplicar();

    const aplicarEscala = () => {
      const loco = st.hovering && alPasar === 'goBonkers' && !reducido;
      escala.set((loco ? 0.8 : 1) * (st.dragging ? 0.96 : 1));
    };

    let raf = 0, ultimo = 0, visible = false, abierto = false;
    const tick = now => {
      raf = 0;
      const dt = ultimo ? Math.min(now - ultimo, 100) / 1000 : 1 / 60;
      ultimo = now;
      velocidad.paso(dt); escala.paso(dt); tiltX.paso(dt); tiltY.paso(dt);
      if (!st.dragging) {
        st.fling *= Math.exp(-dt / 0.7);
        if (Math.abs(st.fling) < 1) st.fling = 0;
        const vel = crucero * velocidad.x + st.fling;
        if (vel) rotacion.v = (rotacion.v + vel * dt) % 360;
      }
      aplicar();
      if (visible) raf = requestAnimationFrame(tick);
    };
    const arrancar = () => { if (!raf && visible && !reducido) { ultimo = 0; raf = requestAnimationFrame(tick); } };

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
        if (visible) {
          if (!abierto) { abierto = true; abanico(); }
          arrancar();
        } else { cancelAnimationFrame(raf); raf = 0; }
      }, { threshold: 0.2 }).observe(host);
    } else { visible = true; abanico(); arrancar(); }

    // ---- interacción ----
    const anguloPuntero = e => {
      const r = host.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      if (Math.hypot(dx, dy) < r.width * 0.06) return null;
      return (Math.atan2(dy, dx) * 180) / Math.PI;
    };

    host.addEventListener('pointerenter', e => {
      st.hovering = true;
      if (!reducido && e.pointerType !== 'touch') velocidad.set(HOVER_SPEED[alPasar] ?? 1);
      aplicarEscala(); arrancar();
    });
    host.addEventListener('pointerleave', () => {
      st.hovering = false;
      velocidad.set(1); tiltX.set(0); tiltY.set(0);
      aplicarEscala(); arrancar();
    });
    host.addEventListener('pointermove', e => {
      if (st.dragging) {
        const ang = anguloPuntero(e);
        if (ang !== null) {
          if (st.angle !== null) {
            let delta = ang - st.angle;
            if (delta > 180) delta -= 360;
            if (delta < -180) delta += 360;
            st.travel += delta;
            rotacion.v = (rotacion.v + delta) % 360;
            st.samples.push([e.timeStamp, st.travel]);
            while (st.samples.length > 2 && e.timeStamp - st.samples[0][0] > 100) st.samples.shift();
          }
          st.angle = ang;
        }
      }
      if (!inclinacionHover || reducido || e.pointerType === 'touch') return;
      const r = host.getBoundingClientRect();
      tiltX.set(-clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1) * inclinacionHover);
      tiltY.set(clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1) * inclinacionHover);
      arrancar();
    });
    host.addEventListener('pointerdown', e => {
      // en pantallas táctiles no se arrastra, para no bloquear el scroll de la página
      if (!arrastrable || e.pointerType === 'touch' || (e.pointerType === 'mouse' && e.button !== 0)) return;
      st.dragging = true; st.fling = 0; st.angle = anguloPuntero(e); st.travel = 0;
      st.samples = [[e.timeStamp, 0]];
      host.setPointerCapture && host.setPointerCapture(e.pointerId);
      host.classList.add('is-dragging');
      aplicarEscala(); arrancar();
    });
    const soltar = e => {
      if (!st.dragging) return;
      st.dragging = false;
      host.classList.remove('is-dragging');
      aplicarEscala();
      const [t0, d0] = st.samples[0];
      const tUltimo = st.samples[st.samples.length - 1][0];
      const transcurrido = e.timeStamp - t0;
      const vel = transcurrido > 0 && e.timeStamp - tUltimo < 80 ? ((st.travel - d0) / transcurrido) * 1000 : 0;
      st.fling = reducido ? 0 : clamp(vel, -MAX_FLING, MAX_FLING) - crucero * velocidad.x;
      arrancar();
    };
    host.addEventListener('pointerup', soltar);
    host.addEventListener('pointercancel', soltar);
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-circular-text]').forEach(iniciar);
  });
})();
