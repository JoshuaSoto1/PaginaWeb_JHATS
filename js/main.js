// ============================================================
// DATOS — Aquí editás la colección (nombres, precios y fotos)
// ============================================================
const WHATSAPP = '50664738037';

// Cada modelo:
//   id      → identificador único
//   nombre  → nombre que se muestra
//   precio  → texto del precio
//   agotado → true si ya no hay unidades (opcional)
//   foto    → foto del modelo
const COLECCION = {
  modelos: [
    { id: 'N1', nombre: 'Rude Awakenings To sad to sin', precio: '₡25.000', foto: 'assets/images/gorras/rude1.webp' },
    { id: 'N2', nombre: 'Rude Awakenings IT IS FINISHED', precio: '₡25.000', foto: 'assets/images/gorras/rude2.webp' },
    { id: 'N3', nombre: 'Rude Awakenings BLIND FAITH', precio: '₡25.000', agotado: true, foto: 'assets/images/gorras/rude3.webp' },
    { id: 'N4', nombre: 'Rude Awakenings IN GOD WE TRUST', precio: '₡25.000', foto: 'assets/images/gorras/rude4.webp' },
    { id: 'N5', nombre: 'Rude Awakenings HEAVEN AND DEATH III', precio: '₡25.000', foto: 'assets/images/gorras/rude5.jpeg' },
    { id: 'N6', nombre: 'Dreamer DTD PINK', precio: '₡25.000', foto: 'assets/images/gorras/dreamer1.webp' },
    { id: 'N7', nombre: 'Dreamer DTD BLACK', precio: '₡25.000', foto: 'assets/images/gorras/dreamer2.webp' },
    { id: 'N8', nombre: 'REBEL HATS SPECTER', precio: '₡25.000', foto: 'assets/images/gorras/rebel1.png' },
    { id: 'N9', nombre: 'REBEL HATS RAPTOR', precio: '₡25.000', foto: 'assets/images/gorras/rebel2.webp' },
    { id: 'N10', nombre: 'REBEL HATS REAPER', precio: '₡25.000', foto: 'assets/images/gorras/rebel3.png' },
    { id: 'N11', nombre: 'REBEL HATS PHANTOM', precio: '₡25.000', foto: 'assets/images/gorras/rebel4.png' },
    { id: 'N12', nombre: 'DANDY HATS SUMMER 2.0', precio: '₡25.000', foto: 'assets/images/gorras/dandy1.png' },
    { id: 'N13', nombre: 'DANDY HATS I AM STAR', precio: '₡25.000', foto: 'assets/images/gorras/dandy2.webp' },
    { id: 'N14', nombre: 'THIRTY ONE STAY THIRTY', precio: '₡25.000', foto: 'assets/images/gorras/thirty1.webp' },
    { id: 'N15', nombre: 'BIGG BOSS SAN JUDAS TOTAL BLACK', precio: '₡25.000', foto: 'assets/images/gorras/sanjudas.webp' },
    { id: 'N16', nombre: 'CHUCKY HATS NARCOS', precio: '₡25.000', foto: 'assets/images/gorras/narcos.webp' },
    { id: 'N17', nombre: 'NY ROJA', precio: '₡25.000', foto: 'assets/images/gorras/roja.webp' },
    { id: 'N18', nombre: 'DANDY HATS ONLY THE BEST', precio: '₡25.000', foto: 'assets/images/gorras/dandy3.jpg' },
    { id: 'N19', nombre: 'AB HATS LA SAGRADO CORAZÓN', precio: '₡25.000', foto: 'assets/images/gorras/abhats.png' },
  ]
};

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const encuadresImagen = new WeakMap();
const TAMANO_ANALISIS_IMAGEN = 160;
const OCUPACION_IMAGEN = 0.74;

function normalizarImagen(img) {
  if (!img.complete || !img.naturalWidth || !img.naturalHeight) return;

  let encuadre = encuadresImagen.get(img);
  if (!encuadre || encuadre.src !== img.currentSrc) {
    const escala = Math.min(
      TAMANO_ANALISIS_IMAGEN / img.naturalWidth,
      TAMANO_ANALISIS_IMAGEN / img.naturalHeight
    );
    const ancho = Math.max(1, Math.round(img.naturalWidth * escala));
    const alto = Math.max(1, Math.round(img.naturalHeight * escala));
    const canvas = document.createElement('canvas');
    canvas.width = ancho;
    canvas.height = alto;
    const contexto = canvas.getContext('2d', { willReadFrequently: true });
    if (!contexto) {
      console.error('No se pudo analizar una imagen del producto: el canvas no está disponible.');
      return;
    }

    contexto.drawImage(img, 0, 0, ancho, alto);
    const pixeles = contexto.getImageData(0, 0, ancho, alto).data;
    let izquierda = ancho;
    let arriba = alto;
    let derecha = -1;
    let abajo = -1;

    for (let y = 0; y < alto; y++) {
      for (let x = 0; x < ancho; x++) {
        const indice = (y * ancho + x) * 4;
        if (pixeles[indice + 3] < 32 ||
            (pixeles[indice] >= 238 && pixeles[indice + 1] >= 238 && pixeles[indice + 2] >= 238)) continue;
        izquierda = Math.min(izquierda, x);
        arriba = Math.min(arriba, y);
        derecha = Math.max(derecha, x + 1);
        abajo = Math.max(abajo, y + 1);
      }
    }

    if (derecha < 0 || abajo < 0) return;
    encuadre = {
      src: img.currentSrc,
      centroX: (izquierda + derecha) / 2 / ancho,
      centroY: (arriba + abajo) / 2 / alto,
      ancho: (derecha - izquierda) / ancho,
      alto: (abajo - arriba) / alto,
    };
    encuadresImagen.set(img, encuadre);
  }

  const marco = img.parentElement;
  if (!marco) return;
  const anchoMarco = marco.clientWidth;
  const altoMarco = marco.clientHeight;
  if (!anchoMarco || !altoMarco) return;

  const escalaImagen = Math.min(
    anchoMarco / img.naturalWidth,
    altoMarco / img.naturalHeight
  );
  const anchoVisible = img.naturalWidth * escalaImagen;
  const altoVisible = img.naturalHeight * escalaImagen;
  const offsetX = (anchoMarco - anchoVisible) / 2;
  const offsetY = (altoMarco - altoVisible) / 2;
  const centroX = offsetX + encuadre.centroX * anchoVisible;
  const centroY = offsetY + encuadre.centroY * altoVisible;
  const zoom = Math.min(anchoMarco, altoMarco) * OCUPACION_IMAGEN /
    Math.max(encuadre.ancho * anchoVisible, encuadre.alto * altoVisible);

  img.style.setProperty('--foto-x', `${((anchoMarco / 2 - centroX) * zoom).toFixed(2)}px`);
  img.style.setProperty('--foto-y', `${((altoMarco / 2 - centroY) * zoom).toFixed(2)}px`);
  img.style.setProperty('--foto-zoom', zoom.toFixed(3));
}

document.addEventListener('DOMContentLoaded', () => {
  renderColeccion();
  initCarrusel();
  initToggleColeccion();
  initDropCTA();
  initFlujoPedido();
  initMenu();
  initNavegacion();
  initRevelado();
  initTextoAnimado();
  fixIOSVideo();
  initMusica();
});

window.addEventListener('resize', () => {
  document.querySelectorAll('.producto__img-wrap img, #detalle-img').forEach(normalizarImagen);
});

// ============================================================
// MENÚ MÓVIL
// ============================================================
function initMenu() {
  const burger = document.querySelector('.navbar__burger');
  const menu = document.getElementById('menu');
  const navbar = document.getElementById('navbar');
  if (!burger || !menu) return;

  burger.addEventListener('click', () => {
    const open = menu.classList.toggle('open');
    burger.setAttribute('aria-expanded', String(open));
    if (navbar) navbar.classList.toggle('menu-open', open);
  });
  menu.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
    menu.classList.remove('open');
    burger.setAttribute('aria-expanded', 'false');
    if (navbar) navbar.classList.remove('menu-open');
  }));
}

function initNavegacion() {
  const navbar = document.getElementById('navbar');
  const links = Array.from(document.querySelectorAll('.navbar__menu [data-seccion]'));
  if (!navbar || !links.length) return;

  const actualizarBarra = () => {
    navbar.classList.toggle('is-scrolled', window.scrollY > 24);
  };
  actualizarBarra();
  window.addEventListener('scroll', actualizarBarra, { passive: true });

  if (!('IntersectionObserver' in window)) return;
  const observador = new IntersectionObserver(entradas => {
    const visibles = entradas
      .filter(entrada => entrada.isIntersecting)
      .sort((a, b) => Math.abs(a.boundingClientRect.top) - Math.abs(b.boundingClientRect.top));
    if (!visibles.length) return;

    const idActual = visibles[0].target.id;
    links.forEach(link => {
      if (link.dataset.seccion === idActual) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }, { rootMargin: '-25% 0px -65% 0px', threshold: 0 });

  links.forEach(link => {
    const seccion = document.getElementById(link.dataset.seccion);
    if (seccion) observador.observe(seccion);
  });
}

function initRevelado() {
  if (!('IntersectionObserver' in window) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const elementos = document.querySelectorAll(
    '.productos__header, .section > .section__wrap > .section__title, .paso, .section__text, .redes .btn-outline, .section__center .btn-outline'
  );
  if (!elementos.length) return;

  const posiciones = new Map();
  elementos.forEach(elemento => {
    if (elemento.matches('.section__title')) elemento.dataset.textoRevelado = '';
    const grupo = elemento.parentElement;
    const indice = posiciones.get(grupo) || 0;
    posiciones.set(grupo, indice + 1);
    elemento.style.setProperty('--indice-revelado', indice);
  });

  const observador = new IntersectionObserver(entradas => {
    entradas.forEach(entrada => {
      if (!entrada.isIntersecting) return;
      entrada.target.classList.add('is-visible');
      observador.unobserve(entrada.target);
    });
  }, { threshold: 0.12 });

  document.body.classList.add('revelado-activo');
  elementos.forEach(elemento => {
    elemento.dataset.revelar = '';
    observador.observe(elemento);
  });
}

function initTextoAnimado() {
  const titulo = document.querySelector('.hero__title');
  if (!titulo || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const texto = titulo.textContent.trim();
  if (!texto) return;

  titulo.setAttribute('aria-label', texto);
  titulo.classList.add('is-typing');

  let indice = 0;
  titulo.replaceChildren();
  texto.split(/(\s+)/).forEach(palabra => {
    if (/^\s+$/.test(palabra)) {
      titulo.append(document.createTextNode(palabra));
      indice += Array.from(palabra).length;
      return;
    }

    const grupo = document.createElement('span');
    grupo.className = 'hero__word';
    grupo.setAttribute('aria-hidden', 'true');
    Array.from(palabra).forEach(letra => {
      const caracter = document.createElement('span');
      caracter.className = 'hero__char';
      caracter.style.setProperty('--indice-letra', indice);
      caracter.textContent = letra;
      grupo.append(caracter);
      indice += 1;
    });
    titulo.append(grupo);
  });

  window.setTimeout(() => titulo.classList.remove('is-typing'), indice * 32 + 450);
}

function initDropCTA() {
  const boton = document.querySelector('.hero__inner a[href="#coleccion"]');
  const coleccion = document.getElementById('coleccion');
  const grid = document.getElementById('productos-grid');
  const grupo = grid && grid.querySelector('.productos__grupo');
  if (!boton || !coleccion || !grupo) return;

  let limpiarAnimacion;
  boton.addEventListener('click', () => {
    coleccion.classList.remove('is-drop-entering');
    const tarjetas = Array.from(grupo.querySelectorAll('.producto:not([hidden])'));
    tarjetas.forEach(tarjeta => {
      tarjeta.classList.remove('producto--entrada');
      tarjeta.style.removeProperty('--indice-entrada');
    });

    void coleccion.offsetWidth;
    coleccion.classList.add('is-drop-entering');
    tarjetas.forEach((tarjeta, indice) => {
      tarjeta.style.setProperty('--indice-entrada', indice);
      tarjeta.classList.add('producto--entrada');
    });

    window.clearTimeout(limpiarAnimacion);
    limpiarAnimacion = window.setTimeout(() => {
      coleccion.classList.remove('is-drop-entering');
      tarjetas.forEach(tarjeta => {
        tarjeta.classList.remove('producto--entrada');
        tarjeta.style.removeProperty('--indice-entrada');
      });
    }, 1500);
  });
}

// ============================================================
// COLECCIÓN — carrusel continuo de modelos
// ============================================================
function renderColeccion() {
  const grid = document.getElementById('productos-grid');
  if (!grid) return;

  const modelos = COLECCION.modelos;
  if (!modelos.length) {
    grid.innerHTML = '<p class="productos__vacio">Próximamente</p>';
    return;
  }

  const renderTarjetas = duplicado => modelos.map(m => {
    const portada = m.foto || '';
    return `
      <button type="button"${duplicado ? ' tabindex="-1"' : ''} class="producto${m.agotado ? ' producto--agotado' : ''}" data-id="${esc(m.id)}">
        <span class="producto__img-wrap">
          <img src="${esc(portada)}" alt="${esc(m.nombre)}" loading="lazy" onerror="this.style.visibility='hidden'" />
          ${m.agotado ? '<span class="producto__tag">Agotado</span>' : ''}
          <span class="producto__ver" aria-hidden="true">Ver detalles <span>↗</span></span>
        </span>
        <span class="producto__nombre">${esc(m.nombre)}</span>
        <span class="producto__precio">${esc(m.precio)}</span>
      </button>`;
  }).join('');

  grid.innerHTML = `
    <div class="productos__track">
      <div class="productos__grupo">${renderTarjetas(false)}</div>
      <div class="productos__grupo" aria-hidden="true">${renderTarjetas(true)}</div>
    </div>
    <button class="productos__flecha productos__flecha--anterior" type="button" aria-label="Modelos anteriores" data-desplazar="-1">‹</button>
    <button class="productos__flecha productos__flecha--siguiente" type="button" aria-label="Más modelos" data-desplazar="1">›</button>`;

  grid.querySelectorAll('.producto__img-wrap img').forEach(img => {
    img.addEventListener('load', () => normalizarImagen(img));
    if (img.complete && img.naturalWidth) normalizarImagen(img);
  });

  grid.addEventListener('click', e => {
    const card = e.target.closest('.producto');
    if (card && !grid.dataset.arrastrando) abrirDetalle(card.dataset.id);
  });
}

function initToggleColeccion() {
  const boton = document.getElementById('productos-toggle');
  const grid = document.getElementById('productos-grid');
  const track = grid && grid.querySelector('.productos__track');
  const paginacion = document.getElementById('productos-paginacion');
  const ayuda = document.getElementById('productos-ayuda');
  const grupo = track && track.querySelector('.productos__grupo');
  if (!boton || !grid || !track || !paginacion || !grupo) return;

  const tarjetas = Array.from(grupo.querySelectorAll('.producto'));
  const cantidadPaginas = Math.min(3, tarjetas.length);
  let paginaActual = 1;

  const mostrarPagina = (pagina, desplazar = false) => {
    paginaActual = pagina;
    const tamanioBase = Math.floor(tarjetas.length / cantidadPaginas);
    const extras = tarjetas.length % cantidadPaginas;
    const inicio = (pagina - 1) * tamanioBase + Math.min(pagina - 1, extras);
    const fin = inicio + tamanioBase + (pagina <= extras ? 1 : 0);
    tarjetas.forEach((tarjeta, indice) => {
      tarjeta.hidden = indice < inicio || indice >= fin;
    });

    tarjetas.forEach(tarjeta => tarjeta.classList.remove('producto--entrada'));
    const visibles = tarjetas.filter(tarjeta => !tarjeta.hidden);
    visibles.forEach((tarjeta, indice) => tarjeta.style.setProperty('--indice-entrada', indice));
    void grid.offsetWidth;
    visibles.forEach(tarjeta => {
      normalizarImagen(tarjeta.querySelector('.producto__img-wrap img'));
      tarjeta.classList.add('producto--entrada');
    });
    if (desplazar && visibles[0]) {
      visibles[0].scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'start'
      });
    }

    paginacion.innerHTML = `
      <button class="productos__pagina productos__pagina--flecha" type="button" data-pagina="${paginaActual - 1}" ${paginaActual === 1 ? 'disabled' : ''} aria-label="Página anterior">‹</button>
      ${Array.from({ length: cantidadPaginas }, (_, indice) => {
        const numero = indice + 1;
        return `<button class="productos__pagina" type="button" data-pagina="${numero}" ${numero === paginaActual ? 'aria-current="page"' : ''} aria-label="Página ${numero}">${numero}</button>`;
      }).join('')}
      <button class="productos__pagina productos__pagina--flecha" type="button" data-pagina="${paginaActual + 1}" ${paginaActual === cantidadPaginas ? 'disabled' : ''} aria-label="Página siguiente">›</button>`;
  };

  boton.addEventListener('click', () => {
    const mostrarCompleto = grid.classList.toggle('is-completo');
    boton.setAttribute('aria-expanded', String(mostrarCompleto));
    boton.textContent = mostrarCompleto ? 'Volver al carrusel' : 'Ver drop completo';
    track.style.transform = mostrarCompleto ? 'none' : '';
    paginacion.hidden = !mostrarCompleto;
    if (ayuda) ayuda.hidden = mostrarCompleto;
    if (mostrarCompleto) mostrarPagina(1);
    else tarjetas.forEach(tarjeta => {
      tarjeta.hidden = false;
      tarjeta.classList.remove('producto--entrada');
    });
  });

  grid.addEventListener('animationend', e => {
    if (!e.target.matches('.producto--entrada')) return;
    e.target.classList.remove('producto--entrada');
    e.target.style.removeProperty('--indice-entrada');
  });

  paginacion.addEventListener('click', e => {
    const botonPagina = e.target.closest('[data-pagina]');
    if (!botonPagina || botonPagina.disabled) return;
    mostrarPagina(Number(botonPagina.dataset.pagina), true);
  });
}

function initCarrusel() {
  const grid = document.getElementById('productos-grid');
  const track = grid && grid.querySelector('.productos__track');
  const grupo = track && track.querySelector('.productos__grupo');
  if (!grid || !track || !grupo) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const velocidad = 65;
  let desplazamiento = 0;
  let anchoGrupo = grupo.getBoundingClientRect().width;
  let ultimoTiempo = 0;
  let pointerId = null;
  let inicioX = 0;
  let inicioDesplazamiento = 0;
  let arrastrando = false;
  let sobreCarrusel = false;
  let enfocado = false;
  grid.querySelectorAll('[data-desplazar]').forEach(boton => {
    boton.addEventListener('click', () => {
      const tarjeta = grupo.querySelector('.producto');
      const paso = tarjeta.getBoundingClientRect().width + parseFloat(getComputedStyle(grupo).gap || 0);
      desplazamiento = ((desplazamiento + Number(boton.dataset.desplazar) * paso) % anchoGrupo + anchoGrupo) % anchoGrupo;
      ultimoTiempo = performance.now();
    });
  });

  const actualizar = tiempo => {
    if (!ultimoTiempo) ultimoTiempo = tiempo;
    const delta = Math.min((tiempo - ultimoTiempo) / 1000, 0.05);
    ultimoTiempo = tiempo;

    if (grid.classList.contains('is-completo')) {
      track.style.transform = 'none';
      requestAnimationFrame(actualizar);
      return;
    }

    if (!reduceMotion && !arrastrando && !sobreCarrusel && !enfocado && document.visibilityState === 'visible') {
      desplazamiento = (desplazamiento + velocidad * delta) % anchoGrupo;
    }

    track.style.transform = `translate3d(${-desplazamiento}px, 0, 0)`;
    requestAnimationFrame(actualizar);
  };
  requestAnimationFrame(actualizar);

  grid.addEventListener('pointerdown', e => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    pointerId = e.pointerId;
    inicioX = e.clientX;
    inicioDesplazamiento = desplazamiento;
    arrastrando = false;
  });

  grid.addEventListener('pointermove', e => {
    if (e.pointerId !== pointerId) return;
    const delta = e.clientX - inicioX;
    if (!arrastrando && Math.abs(delta) > 6) {
      arrastrando = true;
      grid.dataset.arrastrando = 'true';
      grid.classList.add('is-dragging');
      grid.setPointerCapture(pointerId);
    }
    if (!arrastrando) return;

    desplazamiento = ((inicioDesplazamiento - delta) % anchoGrupo + anchoGrupo) % anchoGrupo;
  });

  const terminarArrastre = e => {
    if (e.pointerId !== pointerId) return;
    if (arrastrando) {
      requestAnimationFrame(() => {
        delete grid.dataset.arrastrando;
      });
    }
    pointerId = null;
    arrastrando = false;
    grid.classList.remove('is-dragging');
  };
  grid.addEventListener('pointerup', terminarArrastre);
  grid.addEventListener('pointercancel', terminarArrastre);
  grid.addEventListener('mouseenter', () => { sobreCarrusel = true; });
  grid.addEventListener('mouseleave', () => { sobreCarrusel = false; });
  grid.addEventListener('focusin', () => { enfocado = true; });
  grid.addEventListener('focusout', e => {
    if (!grid.contains(e.relatedTarget)) enfocado = false;
  });
  window.addEventListener('resize', () => {
    anchoGrupo = grupo.getBoundingClientRect().width;
    desplazamiento %= anchoGrupo;
  });
}

// ============================================================
// DETALLE — información del modelo y opciones de WhatsApp
// ============================================================
function abrirDetalle(id) {
  const modelo = COLECCION.modelos.find(m => m.id === id);
  if (!modelo) return;

  const principal = document.getElementById('detalle-img');
  const wa = document.getElementById('detalle-wa');
  const video = document.getElementById('detalle-video');
  const formPedido = document.getElementById('detalle-pedido');
  const iniciarPedido = document.getElementById('detalle-iniciar-pedido');

  document.getElementById('detalle-nombre').textContent = modelo.nombre;
  document.getElementById('detalle-precio').textContent = modelo.precio;
  principal.style.visibility = '';
  principal.addEventListener('load', () => normalizarImagen(principal), { once: true });
  principal.src = modelo.foto || '';
  if (principal.complete && principal.naturalWidth) normalizarImagen(principal);
  principal.alt = modelo.nombre;
  principal.onerror = () => { principal.style.visibility = 'hidden'; };

  formPedido.reset();
  formPedido.hidden = true;
  formPedido.querySelector('input[name="envio"][value^="Envío por Correos"]').disabled = false;
  iniciarPedido.hidden = false;
  wa.hidden = true;
  wa.removeAttribute('href');
  wa.classList.add('is-disabled');
  wa.setAttribute('aria-disabled', 'true');
  wa.setAttribute('tabindex', '-1');

  const textoVideo = encodeURIComponent(`Hola, quiero ver más de este modelo: ${modelo.nombre}.`);
  video.href = `https://wa.me/${WHATSAPP}?text=${textoVideo}`;

  if (modelo.agotado) {
    iniciarPedido.disabled = true;
    iniciarPedido.textContent = 'Agotado';
  } else {
    iniciarPedido.disabled = false;
    iniciarPedido.textContent = 'Pedir por WhatsApp';
  }

  abrirOverlay('detalleOverlay');
  normalizarImagen(principal);
}

function initFlujoPedido() {
  const iniciarPedido = document.getElementById('detalle-iniciar-pedido');
  const form = document.getElementById('detalle-pedido');
  const confirmar = document.getElementById('detalle-wa');
  const nombre = document.getElementById('detalle-nombre');
  if (!iniciarPedido || !form || !confirmar || !nombre) return;

  iniciarPedido.addEventListener('click', () => {
    form.hidden = false;
    iniciarPedido.hidden = true;
    form.querySelector('input[name="pago"]').focus();
  });

  form.addEventListener('change', () => {
    const pago = form.querySelector('input[name="pago"]:checked');
    const envioCorreos = form.querySelector('input[name="envio"][value^="Envío por Correos"]');
    const envioLiberia = form.querySelector('input[name="envio"][value^="Entrega personal"]');

    if (pago && pago.value === 'Efectivo (pago contra entrega)') {
      envioLiberia.checked = true;
      envioCorreos.disabled = true;
    } else {
      envioCorreos.disabled = false;
    }

    const envio = form.querySelector('input[name="envio"]:checked');
    if (!pago || !envio) {
      confirmar.hidden = true;
      confirmar.removeAttribute('href');
      confirmar.classList.add('is-disabled');
      confirmar.setAttribute('aria-disabled', 'true');
      confirmar.setAttribute('tabindex', '-1');
      return;
    }

    const mensaje = [
      'Hola, quiero pedir una gorra.',
      `Modelo: ${nombre.textContent}.`,
      `Método de pago: ${pago.value}.`,
      `Método de envío: ${envio.value}.`
    ].join('\n');
    confirmar.href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(mensaje)}`;
    confirmar.hidden = false;
    confirmar.classList.remove('is-disabled');
    confirmar.removeAttribute('aria-disabled');
    confirmar.removeAttribute('tabindex');
  });

  confirmar.addEventListener('click', e => {
    if (confirmar.getAttribute('aria-disabled') === 'true') e.preventDefault();
  });
}

function cerrarDetalle() { cerrarOverlay('detalleOverlay'); }

// ============================================================
// MODALES (Nosotros y detalle)
// ============================================================
let ultimoFoco = null;

function abrirOverlay(id) {
  const overlay = document.getElementById(id);
  if (!overlay) return;
  ultimoFoco = document.activeElement;
  overlay.classList.add('visible');
  document.body.style.overflow = 'hidden';
  const cerrar = overlay.querySelector('.modal__close');
  if (cerrar) cerrar.focus();
}

function cerrarOverlay(id) {
  const overlay = document.getElementById(id);
  if (!overlay) return;
  overlay.classList.remove('visible');
  if (!document.querySelector('.modal__overlay.visible')) document.body.style.overflow = '';
  if (ultimoFoco && ultimoFoco.focus) ultimoFoco.focus();
}

function abrirModal() { abrirOverlay('modalOverlay'); }
function cerrarModal() { cerrarOverlay('modalOverlay'); }

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    cerrarModal();
    cerrarDetalle();
  }
});

// ============================================================
// FIX iOS — Video autoplay y reanudar al volver
// ============================================================
function fixIOSVideo() {
  const video = document.querySelector('.hero__video');
  if (!video) return;

  video.play().catch(() => {});

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') video.play().catch(() => {});
  });

  window.addEventListener('pageshow', () => video.play().catch(() => {}));

  video.addEventListener('pause', () => {
    setTimeout(() => video.play().catch(() => {}), 300);
  });
}

// ============================================================
// MÚSICA DE FONDO
// ============================================================
function initMusica() {
  const audio = new Audio('assets/audio/beat.mpeg');
  audio.loop = true;
  audio.volume = 0.1;
  const boton = document.getElementById('musica-toggle');
  if (!boton) return;

  boton.addEventListener('click', async () => {
    if (!audio.paused) {
      audio.pause();
      boton.textContent = 'Activar música';
      boton.removeAttribute('title');
      boton.setAttribute('aria-pressed', 'false');
      return;
    }
    try {
      await audio.play();
      boton.textContent = 'Pausar música';
      boton.removeAttribute('title');
      boton.setAttribute('aria-pressed', 'true');
    } catch (error) {
      console.error('No se pudo iniciar la música de fondo.', error);
      boton.textContent = 'Reintentar música';
      boton.title = 'No se pudo reproducir la música. Puedes intentarlo de nuevo.';
      boton.setAttribute('aria-pressed', 'false');
    }
  });

  audio.addEventListener('error', () => {
    console.error('No se pudo cargar assets/audio/beat.mpeg.', audio.error);
  });
}