/*
  PANTALLA "PRÓXIMAMENTE NUEVO DROP..."
  Oculta todo el sitio detrás de una pantalla negra.

  PARA QUITARLA (revelar el drop):
  borra en index.html la línea
      <script src="js/proximamente.js"></script>
  (o cambia ACTIVA a false aquí abajo).
*/
(function () {
  var ACTIVA = true;
  var TEXTO = 'Próximamente Nuevo Drop';
  var VELOCIDAD = 90; // ms por letra
  var VIDEO = 'assets/videos/VideoPerro.mp4'; // video de fondo (el mismo del hero)

  if (!ACTIVA) return;

  // Estilos: se inyectan de inmediato para que el sitio nunca llegue a verse.
  var css =
    'html{background:#000!important;overflow:hidden!important}' +
    'body{visibility:hidden!important}' +
    'body>*:not(#proximamente){display:none!important}' +
    '#proximamente{display:flex!important;opacity:1!important;visibility:visible!important;position:fixed;inset:0;z-index:2147483647;' +
      'background:#000;color:#fff;display:flex;align-items:center;justify-content:center;' +
      'padding:24px;text-align:center;font-family:Montserrat,system-ui,sans-serif;' +
      'font-style:italic;font-weight:500;font-size:clamp(1.25rem,5vw,3rem);letter-spacing:.04em;line-height:1.3}' +
    '#proximamente .prox-video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;' +
      'object-position:center 25%;z-index:0;pointer-events:none}' +
    '#proximamente .prox-velo{position:absolute;inset:0;z-index:1;background:rgba(0,0,0,.55)}' +
    '#proximamente .prox-linea{position:relative;z-index:2}' +
    '@media (min-width:861px){#proximamente .prox-video{object-position:center 58%}}' +
    '#proximamente .prox-cursor{display:inline-block;width:2px;height:1em;margin-left:4px;' +
      'background:#fff;vertical-align:-0.12em;animation:prox-parpadeo .7s steps(1) infinite}' +
    '#proximamente .prox-puntos{display:none}' +
    '#proximamente.listo .prox-cursor{display:none}' +
    '#proximamente.listo .prox-puntos{display:inline}' +
    '#proximamente .prox-puntos span{display:inline-block;animation:prox-punto 1.4s ease-in-out infinite}' +
    '#proximamente .prox-puntos span:nth-child(2){animation-delay:.2s}' +
    '#proximamente .prox-puntos span:nth-child(3){animation-delay:.4s}' +
    '@keyframes prox-parpadeo{50%{opacity:0}}' +
    '@keyframes prox-punto{0%,80%,100%{opacity:.15;transform:translateY(0)}' +
      '40%{opacity:1;transform:translateY(-.25em)}}' +
    '@media (prefers-reduced-motion:reduce){#proximamente .prox-puntos span{animation-name:prox-punto-suave}}' +
    '@keyframes prox-punto-suave{0%,80%,100%{opacity:.15}40%{opacity:1}}';

  var estilo = document.createElement('style');
  estilo.id = 'proximamente-css';
  estilo.textContent = css;
  document.documentElement.appendChild(estilo);

  function montar() {
    var caja = document.createElement('div');
    caja.id = 'proximamente';
    caja.setAttribute('role', 'status');
    caja.setAttribute('aria-label', TEXTO + '...');
    caja.innerHTML =
      '<video class="prox-video" autoplay muted loop playsinline preload="auto" aria-hidden="true">' +
        '<source src="' + VIDEO + '" type="video/mp4" /></video>' +
      '<div class="prox-velo"></div>' +
      '<p class="prox-linea" aria-hidden="true" style="margin:0">' +
        '<span class="prox-texto"></span>' +
        '<span class="prox-cursor"></span>' +
        '<span class="prox-puntos"><span>.</span><span>.</span><span>.</span></span>' +
      '</p>';
    document.body.appendChild(caja);

    // Anti-manipulación: si borran o alteran la pantalla o sus estilos, se restauran.
    function proteger() {
      if (!document.getElementById('proximamente-css')) {
        document.documentElement.appendChild(estilo);
      }
      if (!document.getElementById('proximamente')) {
        document.body.appendChild(caja);
      }
      if (caja.getAttribute('style')) caja.removeAttribute('style');
      document.documentElement.removeAttribute('style');
      if (document.body.getAttribute('style')) document.body.removeAttribute('style');
    }
    new MutationObserver(proteger).observe(document.documentElement, {
      childList: true, subtree: false, attributes: true, attributeFilter: ['style', 'hidden']
    });
    new MutationObserver(proteger).observe(document.body, {
      childList: true, attributes: true, attributeFilter: ['style', 'hidden']
    });
    new MutationObserver(proteger).observe(caja, { attributes: true, attributeFilter: ['style', 'hidden'] });
    setInterval(proteger, 300);

    var video = caja.querySelector('video');
    video.muted = true;
    var p = video.play();
    if (p && p.catch) p.catch(function () {});

    var destino =caja.querySelector('.prox-texto');
    var i = 0;
    (function escribir() {
      destino.textContent = TEXTO.slice(0, i);
      if (i < TEXTO.length) {
        i++;
        setTimeout(escribir, VELOCIDAD);
      } else {
        caja.classList.add('listo');
      }
    })();
  }

  if (document.body) montar();
  else document.addEventListener('DOMContentLoaded', montar);
})();
