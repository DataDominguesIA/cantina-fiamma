/* Cantina Fiamma — comportamento do site (JavaScript puro, sem coleta de dados) */
(function () {
  'use strict';

  var header = document.getElementById('topo');
  var menuBtn = document.getElementById('menuBtn');
  var nav = document.getElementById('nav');

  /* Menu mobile */
  function fecharMenu() {
    nav.classList.remove('aberto');
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.setAttribute('aria-label', 'Abrir menu');
  }
  menuBtn.addEventListener('click', function () {
    var aberto = nav.classList.toggle('aberto');
    menuBtn.setAttribute('aria-expanded', String(aberto));
    menuBtn.setAttribute('aria-label', aberto ? 'Fechar menu' : 'Abrir menu');
  });
  nav.addEventListener('click', function (e) {
    if (e.target.closest('a')) fecharMenu();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') fecharMenu();
  });
  window.addEventListener('resize', function () {
    if (window.innerWidth >= 960) fecharMenu();
  });

  /* Cabeçalho ganha fundo ao rolar */
  function aoRolar() {
    header.classList.toggle('scrolled', window.scrollY > 24);
  }
  aoRolar();
  window.addEventListener('scroll', aoRolar, { passive: true });

  /* Link ativo na navegação */
  var links = nav.querySelectorAll('a[href^="#"]');
  var secoes = [];
  links.forEach(function (a) {
    var alvo = document.querySelector(a.getAttribute('href'));
    if (alvo) secoes.push({ link: a, el: alvo });
  });
  if ('IntersectionObserver' in window) {
    var obsNav = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (en) {
        if (!en.isIntersecting) return;
        links.forEach(function (l) { l.classList.remove('ativo'); });
        secoes.forEach(function (s) {
          if (s.el === en.target) s.link.classList.add('ativo');
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    secoes.forEach(function (s) { obsNav.observe(s.el); });

    /* Animação de entrada (se o GSAP carregar, ele assume esta parte) */
    var usaGsap = !!(window.gsap && window.ScrollTrigger) && !document.documentElement.classList.contains('reduz');
    var obsRev = new IntersectionObserver(function (entradas, obs) {
      entradas.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('visivel');
          obs.unobserve(en.target);
        }
      });
    }, { threshold: 0.12 });
    if (!usaGsap) document.querySelectorAll('.revelar').forEach(function (el) { obsRev.observe(el); });
  } else {
    document.querySelectorAll('.revelar').forEach(function (el) { el.classList.add('visivel'); });
  }

  /* Aberto agora / fechado (horário da cidade) */
  // 0 = domingo ... 6 = sábado; valores em minutos desde 00:00
  var horarios = {
    0: [11 * 60 + 30, 22 * 60],
    1: [17 * 60, 22 * 60],
    2: [17 * 60, 22 * 60],
    3: [17 * 60, 22 * 60],
    4: [17 * 60, 22 * 60],
    5: [11 * 60 + 30, 23 * 60],
    6: [11 * 60 + 30, 23 * 60]
  };
  var nomesDia = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

  function fmt(min) {
    var h = Math.floor(min / 60), m = min % 60;
    return h + 'h' + (m ? String(m).padStart(2, '0') : '');
  }

  function atualizarStatus() {
    var el = document.getElementById('status');
    if (!el) return;
    try {
      var partes = new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/Bahia', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false
      }).formatToParts(new Date());
      var mapa = {};
      partes.forEach(function (p) { mapa[p.type] = p.value; });
      var dias = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
      var dia = dias[mapa.weekday];
      var agora = (parseInt(mapa.hour, 10) % 24) * 60 + parseInt(mapa.minute, 10);
      var h = horarios[dia];
      if (agora >= h[0] && agora < h[1]) {
        el.className = 'status aberto';
        el.innerHTML = '<i></i><b>Aberto agora</b> · até ' + fmt(h[1]);
      } else {
        var prox = agora < h[0] ? dia : (dia + 1) % 7;
        var quando = prox === dia ? 'hoje' : nomesDia[prox];
        el.className = 'status';
        el.innerHTML = '<i></i>Fechado agora · abrimos ' + quando + ' às ' + fmt(horarios[prox][0]);
      }
    } catch (e) {
      el.textContent = '';
    }
  }
  atualizarStatus();
  setInterval(atualizarStatus, 60000);

  /* Ano no rodapé */
  var ano = document.getElementById('ano');
  if (ano) ano.textContent = new Date().getFullYear();
})();

/* ===========================================================
   Movimento e interação: slideshow, stagger, vitrine e lightbox
   =========================================================== */
(function () {
  'use strict';
  var reduz = document.documentElement.classList.contains('reduz');

  /* ---------- Escalonamento do scroll reveal (irmãos entram em cascata) ---------- */
  document.querySelectorAll('.revelar').forEach(function (el) {
    var irmaos = Array.prototype.filter.call(el.parentElement.children, function (n) {
      return n.classList && n.classList.contains('revelar');
    });
    var pos = irmaos.indexOf(el);
    el.style.setProperty('--d', (Math.min(pos, 5) * 0.09).toFixed(2) + 's');
  });

  /* ---------- Hero: slideshow com Ken Burns + controles ---------- */
  var slides = Array.prototype.slice.call(document.querySelectorAll('.hero-slides .slide'));
  var pontos = Array.prototype.slice.call(document.querySelectorAll('#heroPontos .hero-dot'));
  var DUR = 6500;
  var atual = 0, timer = null;

  function marcarPontos(idx) {
    pontos.forEach(function (p, i) {
      p.classList.toggle('feito', i < idx);
      p.classList.remove('ativo');
      if (i === idx) { void p.offsetWidth; p.style.setProperty('--dur', DUR + 'ms'); p.classList.add('ativo'); }
    });
  }
  function ir(prox) {
    prox = (prox + slides.length) % slides.length;
    if (prox === atual) return;
    var saindo = slides[atual];
    saindo.classList.remove('ativo');
    saindo.classList.add('saindo');
    setTimeout(function () { saindo.classList.remove('saindo'); }, 2000);
    var entra = slides[prox];
    var im = entra.querySelector('img');
    if (im) { im.style.animation = 'none'; void im.offsetWidth; im.style.animation = ''; }
    entra.classList.add('ativo');
    atual = prox;
    marcarPontos(atual);
  }
  function iniciar() {
    if (slides.length < 2 || timer) return;
    timer = setInterval(function () { ir(atual + 1); }, DUR);
  }
  function parar() { clearInterval(timer); timer = null; }
  function reiniciar() { parar(); marcarPontos(atual); iniciar(); }

  if (slides.length) {
    marcarPontos(0);
    iniciar();
    var bAnt = document.getElementById('heroAnt'), bProx = document.getElementById('heroProx');
    if (bAnt) bAnt.addEventListener('click', function () { ir(atual - 1); reiniciar(); });
    if (bProx) bProx.addEventListener('click', function () { ir(atual + 1); reiniciar(); });
    pontos.forEach(function (p, i) { p.addEventListener('click', function () { ir(i); reiniciar(); }); });
    document.addEventListener('visibilitychange', function () { document.hidden ? parar() : iniciar(); });
    // pausa quando a capa sai da tela (economiza bateria no celular)
    var capa = document.getElementById('capa');
    if (capa && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (e) { e[0].isIntersecting ? iniciar() : parar(); }, { threshold: 0.05 }).observe(capa);
    }
  }

  /* ---------- Vitrine: abas com animação ---------- */
  var abas = Array.prototype.slice.call(document.querySelectorAll('.aba'));
  var fotos = Array.prototype.slice.call(document.querySelectorAll('.foto'));

  function filtrar(cat) {
    var n = 0;
    fotos.forEach(function (f) {
      var ok = cat === 'todos' || f.getAttribute('data-cat') === cat;
      f.classList.toggle('oculto', !ok);
      f.classList.remove('entrando');
      if (ok) {
        // já visíveis por scroll reveal; só reinicia a animação de entrada
        f.classList.add('visivel');
        void f.offsetWidth;
        f.style.setProperty('--e', (n * 0.06).toFixed(2) + 's');
        f.classList.add('entrando');
        n++;
      }
    });
    var gal = document.getElementById('galeria');
    if (gal) gal.scrollLeft = 0;
    if (window.ScrollTrigger) { clearTimeout(filtrar._t); filtrar._t = setTimeout(function () { window.ScrollTrigger.refresh(); }, 120); }
  }
  abas.forEach(function (a) {
    a.addEventListener('click', function () {
      abas.forEach(function (b) { b.setAttribute('aria-selected', String(b === a)); });
      filtrar(a.getAttribute('data-filtro'));
    });
  });

  /* ---------- Lightbox ---------- */
  var lb = document.getElementById('lb');
  var lbImg = document.getElementById('lbImg');
  var lbNome = document.getElementById('lbNome');
  var lbTag = document.getElementById('lbTag');
  var lbCont = document.getElementById('lbContador');
  var lista = [], idx = 0, ultimoFoco = null;

  function visiveis() { return fotos.filter(function (f) { return !f.classList.contains('oculto'); }); }

  function mostrar(i) {
    idx = (i + lista.length) % lista.length;
    var f = lista[idx], im = f.querySelector('img');
    var clone = lbImg.cloneNode(false);           // reinicia a animação de entrada
    clone.src = im.currentSrc || im.src;
    clone.alt = f.getAttribute('data-nome');
    lbImg.parentNode.replaceChild(clone, lbImg);
    lbImg = clone;
    lbNome.textContent = f.getAttribute('data-nome');
    lbTag.textContent = f.getAttribute('data-tag');
    lbCont.textContent = (idx + 1) + ' de ' + lista.length;
  }
  function abrir(f) {
    lista = visiveis();
    ultimoFoco = f;
    lb.hidden = false;
    lb.classList.add('aberto');
    document.body.classList.add('travado');
    if (window.__lenis) window.__lenis.stop();
    mostrar(lista.indexOf(f));
    document.getElementById('lbFechar').focus();
  }
  function fechar() {
    lb.classList.remove('aberto');
    lb.hidden = true;
    document.body.classList.remove('travado');
    if (window.__lenis) window.__lenis.start();
    if (ultimoFoco) ultimoFoco.focus();
  }
  fotos.forEach(function (f) { f.addEventListener('click', function () { abrir(f); }); });
  document.getElementById('lbFechar').addEventListener('click', fechar);
  document.getElementById('lbAnt').addEventListener('click', function () { mostrar(idx - 1); });
  document.getElementById('lbProx').addEventListener('click', function () { mostrar(idx + 1); });
  lb.addEventListener('click', function (e) { if (e.target === lb) fechar(); });
  document.addEventListener('keydown', function (e) {
    if (!lb.classList.contains('aberto')) return;
    if (e.key === 'Escape') fechar();
    else if (e.key === 'ArrowLeft') mostrar(idx - 1);
    else if (e.key === 'ArrowRight') mostrar(idx + 1);
    else if (e.key === 'Tab') {                   // mantém o foco dentro do modal
      var foc = lb.querySelectorAll('button');
      var primeiro = foc[0], ultimo = foc[foc.length - 1];
      if (e.shiftKey && document.activeElement === primeiro) { e.preventDefault(); ultimo.focus(); }
      else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primeiro.focus(); }
    }
  });
  // arrastar com o dedo para trocar de foto
  var x0 = null;
  lb.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', function (e) {
    if (x0 === null) return;
    var dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 50) mostrar(idx + (dx < 0 ? 1 : -1));
    x0 = null;
  });
})();


/* ===========================================================
   Imersivo: tilt 3D, Lenis, GSAP + ScrollTrigger (parallax e coreografia)
   =========================================================== */
(function () {
  'use strict';

  /* ---------- Tilt 3D nos cards (mouse e toque, sem depender de bibliotecas) ---------- */
  (document.documentElement.classList.contains('leve') ? [] : document.querySelectorAll('.foto')).forEach(function (card) {
    var inn = card.querySelector('.foto-in');
    var pt = null, raf = 0;
    function aplicar() {
      raf = 0;
      if (!pt) return;
      var r = card.getBoundingClientRect();
      var px = Math.min(1, Math.max(0, (pt.x - r.left) / r.width));
      var py = Math.min(1, Math.max(0, (pt.y - r.top) / r.height));
      inn.style.setProperty('--ry', ((px - 0.5) * 14).toFixed(2) + 'deg');
      inn.style.setProperty('--rx', ((0.5 - py) * 14).toFixed(2) + 'deg');
      inn.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
      inn.style.setProperty('--my', (py * 100).toFixed(1) + '%');
    }
    function mover(e) {
      pt = { x: e.clientX, y: e.clientY };
      card.classList.add('tilt');
      if (!raf) raf = requestAnimationFrame(aplicar);
    }
    function soltar() {
      pt = null;
      card.classList.remove('tilt');
      inn.style.setProperty('--rx', '0deg');
      inn.style.setProperty('--ry', '0deg');
    }
    card.addEventListener('pointerenter', mover);
    card.addEventListener('pointermove', mover);
    card.addEventListener('pointerdown', mover);
    card.addEventListener('pointerleave', soltar);
    card.addEventListener('pointerup', soltar);
    card.addEventListener('pointercancel', soltar);
  });

  /* ---------- GSAP / ScrollTrigger / Lenis (carregados por CDN; o site funciona sem eles) ---------- */
  var g = window.gsap, ST = window.ScrollTrigger;
  if (!g || !ST) return;
  var reduz = document.documentElement.classList.contains('reduz');
  g.registerPlugin(ST);
  ST.config({ ignoreMobileResize: true });

  var header = document.getElementById('topo');
  var lenis = null;

  if (!reduz) {
    document.documentElement.classList.add('gsap-on');

    /* Rolagem aveludada */
    if (window.Lenis) {
      lenis = new window.Lenis({
        duration: 1.15,
        easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
        smoothWheel: true
      });
      window.__lenis = lenis;
      lenis.on('scroll', ST.update);
      g.ticker.add(function (t) { lenis.raf(t * 1000); });
      g.ticker.lagSmoothing(0);
    }

    /* Links âncora seguem a rolagem suave */
    document.querySelectorAll('a[href^="#"]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var id = a.getAttribute('href');
        if (id.length < 2) return;
        var alvo = document.querySelector(id);
        if (!alvo) return;
        e.preventDefault();
        var off = id === '#capa' ? 0 : -(header.offsetHeight - 4);
        if (lenis) lenis.scrollTo(alvo, { offset: off, duration: 1.6 });
        else window.scrollTo({ top: alvo.getBoundingClientRect().top + window.scrollY + off, behavior: 'smooth' });
      });
    });

    /* Entrada dos blocos: de baixo para cima, em cascata */
    ST.batch('.revelar', {
      start: 'top 90%',
      once: true,
      onEnter: function (lote) {
        lote.forEach(function (el) { el.classList.add('visivel'); });
        g.to(lote, { opacity: 1, y: 0, duration: 1.1, ease: 'power3.out', stagger: 0.12, overwrite: true });
      }
    });

    /* Títulos: palavra a palavra, saindo de uma máscara */
    function dividir(no) {
      Array.prototype.slice.call(no.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (parte) {
            if (!parte) return;
            if (/^\s+$/.test(parte)) { frag.appendChild(document.createTextNode(' ')); return; }
            var w = document.createElement('span'); w.className = 'w'; w.setAttribute('aria-hidden', 'true');
            var wi = document.createElement('span'); wi.className = 'wi'; wi.textContent = parte;
            w.appendChild(wi); frag.appendChild(w);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1) {
          dividir(n);
        }
      });
    }
    document.querySelectorAll('.split').forEach(function (h) {
      h.setAttribute('aria-label', h.textContent.trim());
      dividir(h);
      var palavras = h.querySelectorAll('.wi');
      g.set(palavras, { yPercent: 118 });
      g.to(palavras, {
        yPercent: 0, duration: 1.15, ease: 'power4.out', stagger: 0.08,
        scrollTrigger: { trigger: h, start: 'top 88%', once: true }
      });
    });

    /* Parallax: a imagem desliza dentro da moldura enquanto a página rola */
    g.utils.toArray('[data-parallax]').forEach(function (img) {
      var moldura = img.closest('.moldura, .cantina-foto, .cena-moldura');
      if (!moldura) return;
      g.set(img, { scale: 1.16 });
      g.fromTo(img, { yPercent: -6 }, {
        yPercent: 6, ease: 'none',
        scrollTrigger: { trigger: moldura, start: 'top bottom', end: 'bottom top', scrub: true }
      });
    });

    /* Capa: o fundo desce mais devagar que o texto (profundidade) */
    g.to('.hero-slides', {
      yPercent: 8, ease: 'none',
      scrollTrigger: { trigger: '#capa', start: 'top top', end: 'bottom top', scrub: true }
    });
    g.to('.hero-in', {
      y: -70, opacity: 0, ease: 'none',
      scrollTrigger: { trigger: '#capa', start: '25% top', end: 'bottom top', scrub: true }
    });

    /* Experiência: cada foto anda numa velocidade (só em telas grandes) */
    var mm = g.matchMedia();
    mm.add('(min-width: 760px)', function () {
      g.utils.toArray('.exp-foto').forEach(function (f) {
        var d = parseFloat(f.getAttribute('data-depth')) || 0;
        g.fromTo(f, { y: -d * 55 }, {
          y: d * 55, ease: 'none',
          scrollTrigger: { trigger: '.exp-mosaico', start: 'top bottom', end: 'bottom top', scrub: true }
        });
      });
    });
  }

  window.addEventListener('load', function () { ST.refresh(); });
})();


/* ===========================================================
   Capa viva: brasas douradas (canvas leve) e subtítulo rotativo (GSAP)
   =========================================================== */
(function () {
  'use strict';
  var capa = document.getElementById('capa');
  if (!capa) return;
  var reduz = document.documentElement.classList.contains('reduz');

  /* ---------- WhatsApp flutuante some enquanto a capa está visível ---------- */
  var flut = document.querySelector('.wpp-flutuante');
  if (flut && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (e) { flut.classList.toggle('oculto-capa', e[0].intersectionRatio > 0.4); }, { threshold: [0, 0.4, 0.6, 1] }).observe(capa);
    flut.classList.add('oculto-capa');
  }

  /* ---------- Subtítulo rotativo ---------- */
  var itens = Array.prototype.slice.call(capa.querySelectorAll('.sub-item'));
  if (itens.length > 1) {
    var cur = 0, g = window.gsap, rodando = true;
    function acessivel(i) { itens.forEach(function (el, k) { el.setAttribute('aria-hidden', k === i ? 'false' : 'true'); }); }
    function trocar() {
      if (!rodando) return;
      var de = itens[cur], para = itens[(cur + 1) % itens.length];
      cur = (cur + 1) % itens.length;
      acessivel(cur);
      if (g) {
        g.timeline()
          .to(de, { opacity: 0, y: -16, duration: 0.55, ease: 'power2.in' })
          .fromTo(para, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.75, ease: 'power3.out' }, '-=0.1');
      } else {
        de.classList.remove('ativo'); para.classList.add('ativo');
      }
    }
    if (g) g.set(itens[0], { opacity: 1, y: 0 });
    setInterval(trocar, 4600);
    document.addEventListener('visibilitychange', function () { rodando = !document.hidden; });
  }

  /* ---------- Brasas / luzes quentes ---------- */
  var cv = document.getElementById('brasas');
  if (document.documentElement.classList.contains('leve')) return;
  if (!cv || !cv.getContext) return;
  var ctx = cv.getContext('2d');
  var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  var W = 0, H = 0, ps = [], raf = 0, ativo = false, ultimo = 0;

  // sprite pré-renderizado (um brilho dourado): desenhar imagem é bem mais barato que gradiente por partícula
  var spr = document.createElement('canvas'); spr.width = spr.height = 48;
  var sc = spr.getContext('2d');
  var gr = sc.createRadialGradient(24, 24, 0, 24, 24, 24);
  gr.addColorStop(0, 'rgba(255,244,214,1)');
  gr.addColorStop(0.25, 'rgba(240,184,92,.85)');
  gr.addColorStop(0.6, 'rgba(200,120,40,.25)');
  gr.addColorStop(1, 'rgba(200,120,40,0)');
  sc.fillStyle = gr; sc.fillRect(0, 0, 48, 48);

  function nova(inicio) {
    return {
      x: Math.random() * W,
      y: inicio ? Math.random() * H : H + 20 + Math.random() * 60,
      r: 4 + Math.random() * 11,                 // tamanho do brilho em px
      vy: 12 + Math.random() * 26,              // sobe devagar (px/s)
      amp: 8 + Math.random() * 26,              // balanço lateral
      fq: 0.25 + Math.random() * 0.6,
      fase: Math.random() * 6.28,
      a: 0.5 + Math.random() * 0.5
    };
  }
  function medir() {
    W = capa.clientWidth; H = capa.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var n = W < 700 ? 24 : 46;
    ps = []; for (var i = 0; i < n; i++) ps.push(nova(true));
  }
  function quadro(t) {
    if (!ativo) return;
    var dt = Math.min(0.05, (t - ultimo) / 1000 || 0.016); ultimo = t;
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < ps.length; i++) {
      var p = ps[i];
      p.y -= p.vy * dt;
      var x = p.x + Math.sin(t / 1000 * p.fq + p.fase) * p.amp;
      var topo = p.y / H;                         // some perto do topo
      var piscar = 0.65 + 0.35 * Math.sin(t / 1000 * 2.2 + p.fase * 3);
      var al = p.a * piscar * Math.min(1, topo * 2.2) * Math.min(1, (H - p.y) / 60 + 0.1);
      if (p.y < -20) { ps[i] = nova(false); continue; }
      ctx.globalAlpha = Math.max(0, Math.min(1, al));
      var s = p.r * 2;
      ctx.drawImage(spr, x - s / 2, p.y - s / 2, s, s);
    }
    ctx.globalAlpha = 1;
    raf = requestAnimationFrame(quadro);
  }
  function ligar() { if (ativo) return; ativo = true; ultimo = performance.now(); raf = requestAnimationFrame(quadro); }
  function desligar() { ativo = false; cancelAnimationFrame(raf); }

  medir();
  var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(medir, 200); });
  document.addEventListener('visibilitychange', function () { document.hidden ? desligar() : ligar(); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) { e[0].isIntersecting ? ligar() : desligar(); }, { threshold: 0.02 }).observe(capa);
  } else { ligar(); }
})();


/* ===========================================================
   Hover e cursor: luz ambiente, parallax do mouse e botões magnéticos.
   Só em dispositivos com mouse (telas touch não ativam). JavaScript puro:
   funciona mesmo se as bibliotecas do CDN não carregarem.
   =========================================================== */
(function () {
  'use strict';
  var temMouse = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (!temMouse) return;

  var capa = document.getElementById('capa');
  var luz = document.getElementById('heroLuz');
  var parFundo = document.getElementById('parFundo');
  var parBrasas = document.getElementById('parBrasas');

  // cada "alvo" tem posição atual e desejada; um laço suaviza o caminho (lerp)
  function par(el) { return { el: el, x: 0, y: 0, tx: 0, ty: 0 }; }
  var fLuz = par(luz), fFundo = par(parFundo), fBrasas = par(parBrasas);
  var botoes = Array.prototype.slice.call(document.querySelectorAll('.hero-btns .btn, .nav > .btn')).map(function (el) {
    var o = par(el); o.ativo = false; return o;
  });
  var rodando = false, ultimoT = 0;

  function passo(o, k) {
    o.x += (o.tx - o.x) * k;
    o.y += (o.ty - o.y) * k;
    return Math.abs(o.tx - o.x) > 0.05 || Math.abs(o.ty - o.y) > 0.05;
  }
  function tick(t) {
    var dt = Math.min(0.05, (t - ultimoT) / 1000 || 0.016); ultimoT = t;
    var f = 60 * dt;                                    // normaliza para 60fps
    var movendo = false;
    if (luz && passo(fLuz, 1 - Math.pow(1 - 0.12, f))) movendo = true;
    if (parFundo && passo(fFundo, 1 - Math.pow(1 - 0.06, f))) movendo = true;
    if (parBrasas && passo(fBrasas, 1 - Math.pow(1 - 0.08, f))) movendo = true;
    if (luz) luz.style.transform = 'translate3d(' + fLuz.x.toFixed(1) + 'px,' + fLuz.y.toFixed(1) + 'px,0)';
    if (parFundo) parFundo.style.transform = 'translate3d(' + fFundo.x.toFixed(2) + 'px,' + fFundo.y.toFixed(2) + 'px,0)';
    if (parBrasas) parBrasas.style.transform = 'translate3d(' + fBrasas.x.toFixed(2) + 'px,' + fBrasas.y.toFixed(2) + 'px,0)';
    botoes.forEach(function (b) {
      if (passo(b, 1 - Math.pow(1 - 0.16, f))) movendo = true;
      b.el.style.transform = 'translate3d(' + b.x.toFixed(2) + 'px,' + b.y.toFixed(2) + 'px,0)';
    });
    if (movendo) requestAnimationFrame(tick); else rodando = false;
  }
  function acordar() { if (!rodando) { rodando = true; ultimoT = performance.now(); requestAnimationFrame(tick); } }

  /* ---------- Capa: luz que segue o cursor + parallax em profundidade ---------- */
  if (capa) {
    fLuz.x = fLuz.tx = capa.clientWidth / 2; fLuz.y = fLuz.ty = capa.clientHeight / 2;
    capa.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var r = capa.getBoundingClientRect();
      var px = e.clientX - r.left, py = e.clientY - r.top;
      var nx = px / r.width - 0.5, ny = py / r.height - 0.5;   // -0.5 .. 0.5
      fLuz.tx = px; fLuz.ty = py;
      fFundo.tx = -nx * 40; fFundo.ty = -ny * 26;               // fundo: sentido oposto ao cursor
      fBrasas.tx = nx * 56; fBrasas.ty = ny * 36;               // brasas: acompanham o cursor
      luz.classList.add('ativa');
      acordar();
    });
    capa.addEventListener('pointerleave', function () {
      luz.classList.remove('ativa');
      fFundo.tx = fFundo.ty = fBrasas.tx = fBrasas.ty = 0;
      acordar();
    });
  }

  /* ---------- Botões magnéticos ---------- */
  var RAIO = 90, FORCA = 0.3, MAX = 11;
  window.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return;
    botoes.forEach(function (b) {
      var r = b.el.getBoundingClientRect();
      var cx = r.left - b.x + r.width / 2, cy = r.top - b.y + r.height / 2;   // centro sem o deslocamento atual
      var dx = e.clientX - cx, dy = e.clientY - cy;
      if (Math.abs(dx) < r.width / 2 + RAIO && Math.abs(dy) < r.height / 2 + RAIO) {
        b.ativo = true;
        b.tx = Math.max(-MAX, Math.min(MAX, dx * FORCA));
        b.ty = Math.max(-MAX, Math.min(MAX, dy * FORCA));
        acordar();
      } else if (b.ativo) {
        b.ativo = false; b.tx = 0; b.ty = 0; acordar();
      }
    });
  }, { passive: true });
  document.addEventListener('pointerleave', function () {
    botoes.forEach(function (b) { b.ativo = false; b.tx = 0; b.ty = 0; });
    acordar();
  });
})();


/* ===========================================================
   Seções vivas: A Cantina, Experiência, Kids/Rodízio/Eventos
   (só transform/opacity/clip-path; 60fps no celular)
   =========================================================== */
(function () {
  'use strict';
  var g = window.gsap, ST = window.ScrollTrigger;
  var reduz = document.documentElement.classList.contains('reduz');
  var mouse = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ----- luz que segue o mouse dentro dos cartões (CSS vars, sem layout) ----- */
  if (mouse) {
    Array.prototype.forEach.call(document.querySelectorAll('.cartao'), function (card) {
      var raf = 0, p = null;
      function aplicar() {
        raf = 0; if (!p) return;
        var r = card.getBoundingClientRect();
        card.style.setProperty('--mx', ((p.x - r.left) / r.width * 100).toFixed(1) + '%');
        card.style.setProperty('--my', ((p.y - r.top) / r.height * 100).toFixed(1) + '%');
      }
      card.addEventListener('pointermove', function (e) { p = { x: e.clientX, y: e.clientY }; if (!raf) raf = requestAnimationFrame(aplicar); });
    });
  }

  if (!g || !ST) return;
  g.registerPlugin(ST);

  /* ----- A Cantina: fotos secundárias entram deslizando; selo e brilho ----- */
  var cena = document.getElementById('cena');
  if (cena) {
    var b = cena.querySelector('.cena-b'), c = cena.querySelector('.cena-c'), s = cena.querySelector('.cena-selo');
    g.set([b, c], { opacity: 0 });
    g.set(b, { x: -40, y: 40 }); g.set(c, { x: 40, y: -30 }); g.set(s, { opacity: 0, scale: 0.4, rotate: -90 });
    ST.create({ trigger: cena, start: 'top 80%', once: true, onEnter: function () {
      g.to(b, { opacity: 1, x: 0, y: 0, duration: 1.2, ease: 'power3.out', delay: 0.25 });
      g.to(c, { opacity: 1, x: 0, y: 0, duration: 1.2, ease: 'power3.out', delay: 0.4 });
      g.to(s, { opacity: 1, scale: 1, rotate: 0, duration: 1.1, ease: 'back.out(1.8)', delay: 0.7 });
    } });
    if (!reduz) {
      [b, c].forEach(function (el) {
        var v = parseFloat(el.getAttribute('data-vel')) || 0;
        g.fromTo(el, { yPercent: v * 8 }, { yPercent: -v * 8, ease: 'none', scrollTrigger: { trigger: cena, start: 'top bottom', end: 'bottom top', scrub: true } });
      });
    }
  }

  /* ----- Experiência ----- */
  var exp = document.getElementById('experiencia');
  if (exp) {
    // fotos: máscara que sobe, e o número ao lado "cai" em cascata
    g.utils.toArray('.exp-foto').forEach(function (f, i) {
      var m = f.querySelector('.moldura'), n = f.querySelector('.exp-num'), t = f.querySelector('.exp-tag'), cap = f.querySelector('figcaption');
      g.set(m, { clipPath: 'inset(100% 0% 0% 0%)' });
      g.set([n, t, cap], { opacity: 0, y: 22 });
      ST.create({ trigger: f, start: 'top 85%', once: true, onEnter: function () {
        var tl = g.timeline({ delay: i * 0.12 });
        tl.to(m, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.25, ease: 'power4.inOut' })
          .to(n, { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out' }, 0.5)
          .to(t, { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out' }, 0.7)
          .to(cap, { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out' }, 0.8);
      } });
    });
    // palavra gigante desliza na horizontal conforme a rolagem
    var pal = exp.querySelector('.exp-palavra');
    if (pal && !reduz) {
      g.fromTo(pal, { xPercent: -50, y: 30 }, { xPercent: -50, y: -30, ease: 'none', scrollTrigger: { trigger: exp, start: 'top bottom', end: 'bottom top', scrub: true } });
    }
    // frase: palavra a palavra
    var fr = exp.querySelector('.frase-t');
    if (fr) {
      var txt = fr.textContent; fr.textContent = '';
      var ws = txt.split(/(\s+)/).map(function (p) {
        if (/^\s+$/.test(p)) { fr.appendChild(document.createTextNode(' ')); return null; }
        var w = document.createElement('span'); w.className = 'w';
        var wi = document.createElement('span'); wi.className = 'wi'; wi.textContent = p;
        w.appendChild(wi); fr.appendChild(w); return wi;
      }).filter(Boolean);
      g.set(ws, { yPercent: 115 });
      ST.create({ trigger: fr, start: 'top 85%', once: true, onEnter: function () {
        g.to(ws, { yPercent: 0, duration: 1.1, ease: 'power4.out', stagger: 0.07 });
      } });
    }
  }

  /* ----- Kids / Rodízio / Eventos: ícones "estouram" e fotos deslizam ----- */
  g.utils.toArray('#kids-rodizio .cartao').forEach(function (card, i) {
    var ic = card.querySelector('.icone');
    if (ic) {
      g.set(ic, { scale: 0.3, rotate: -40, opacity: 0 });
      ST.create({ trigger: card, start: 'top 88%', once: true, onEnter: function () {
        g.to(ic, { scale: 1, rotate: 0, opacity: 1, duration: 1, ease: 'back.out(2)', delay: 0.25 + i * 0.1 });
      } });
    }
  });
  if (!reduz) {
    g.utils.toArray('#kids-rodizio .evt-foto, #kids-rodizio .duo .moldura').forEach(function (m) { /* parallax interno já feito por [data-parallax] */ });
  }
  window.addEventListener('load', function () { ST.refresh(); });
})();


/* ===========================================================
   Progresso de rolagem (barra dourada no topo) + voltar ao topo com anel
   Um único listener passivo, tudo em transform/opacity via rAF.
   =========================================================== */
(function () {
  'use strict';
  var barra = document.querySelector('#progresso i');
  var topo = document.getElementById('vtopo');
  var anel = topo && topo.querySelector('.vtopo-anel');
  if (!barra && !topo) return;
  var CIRC = 131.95, raf = 0, ultimo = -1;
  function pintar() {
    raf = 0;
    var de = document.documentElement;
    var max = de.scrollHeight - window.innerHeight;
    var p = max > 0 ? Math.min(1, Math.max(0, (window.pageYOffset || de.scrollTop) / max)) : 0;
    if (Math.abs(p - ultimo) < 0.0004) return;
    ultimo = p;
    if (barra) barra.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    if (anel) anel.style.strokeDashoffset = (CIRC * (1 - p)).toFixed(2);
    if (topo) topo.classList.toggle('on', (window.pageYOffset || de.scrollTop) > 700);
  }
  function pedir() { if (!raf) raf = requestAnimationFrame(pintar); }
  window.addEventListener('scroll', pedir, { passive: true });
  window.addEventListener('resize', pedir);
  window.addEventListener('load', pedir);
  pintar();
  if (topo) topo.addEventListener('click', function () {
    if (window.__lenis) window.__lenis.scrollTo(0, { duration: 1.8 });
    else window.scrollTo({ top: 0, behavior: 'smooth' });
  });
})();


/* ===========================================================
   Vida nas seções: fotos que trocam, abas com pílula, status da casa, mapa
   =========================================================== */
(function () {
  'use strict';

  /* ---------- A Cantina: cada moldura troca de foto (fusão + zoom lento) ---------- */
  var pilhas = Array.prototype.slice.call(document.querySelectorAll('.cena .pilha, .exp-foto .pilha, .duo .pilha, .evt-foto .pilha'));
  pilhas.forEach(function (p, idx) {
    var imgs = Array.prototype.slice.call(p.querySelectorAll('img'));
    if (imgs.length < 2) return;
    var moldura = p.parentNode, atual = 0, timer = 0, visivel = false;
    var fig = p.closest ? p.closest('.exp-foto') : null, pontos = null, ms = 4800 + idx * 900;
    if (fig) {
      pontos = document.createElement('div'); pontos.className = 'exp-pontos'; pontos.setAttribute('aria-hidden', 'true');
      imgs.forEach(function (_, k) { var d = document.createElement('i'); d.style.setProperty('--dur', (ms / 1000) + 's'); if (k === 0) d.className = 'on'; pontos.appendChild(d); });
      var cap = fig.querySelector('figcaption'); if (cap) cap.parentNode.insertBefore(pontos, cap.nextSibling);
    }
    function trocar() {
      var ant = imgs[atual]; atual = (atual + 1) % imgs.length;
      var prox = imgs[atual];
      ant.classList.remove('on'); ant.classList.add('sai');
      prox.classList.remove('sai'); void prox.offsetWidth; prox.classList.add('on');
      moldura.classList.remove('troca'); void moldura.offsetWidth; moldura.classList.add('troca');
      setTimeout(function () { ant.classList.remove('sai'); }, 1400);
      if (fig) {
        var alvos = fig.querySelectorAll('[data-troca]');
        Array.prototype.forEach.call(alvos, function (el) { el.classList.add('mudando'); });
        setTimeout(function () {
          Array.prototype.forEach.call(alvos, function (el) {
            if (el.classList.contains('exp-tag')) el.textContent = prox.getAttribute('data-tag') || el.textContent;
            else el.textContent = prox.getAttribute('data-cap') || el.textContent;
            el.classList.remove('mudando');
          });
        }, 380);
        if (pontos) Array.prototype.forEach.call(pontos.children, function (d, k) { d.classList.toggle('on', k === atual); });
      }
    }
    function ligar() { if (!timer && visivel && !document.hidden) timer = setInterval(trocar, fig ? ms : 3800 + (idx % 4) * 650); }
    function parar() { clearInterval(timer); timer = 0; }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (e) { visivel = e[0].isIntersecting; visivel ? ligar() : parar(); }, { threshold: 0.15 }).observe(moldura);
    } else { visivel = true; ligar(); }
    document.addEventListener('visibilitychange', function () { document.hidden ? parar() : ligar(); });
    moldura.addEventListener('pointerenter', function () { if (window.matchMedia('(hover:hover)').matches) trocar(); });
  });

  /* ---------- Destaques: pílula deslizante, contagem e brilho nos cartões ---------- */
  var barra = document.getElementById('abas');
  var pill = document.getElementById('abaPill');
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.aba'));
  var fotos = Array.prototype.slice.call(document.querySelectorAll('.foto'));
  var nEl = document.getElementById('contaN'), tEl = document.getElementById('contaT');
  var nomes = { todos: 'pratos e drinks', massas: 'massas e risotos', mar: 'do mar e carnes', pizzas: 'pizzas do forno à lenha', drinks: 'drinks e sobremesas' };

  fotos.forEach(function (f) {
    var fi = f.querySelector('.foto-in');
    if (fi && !fi.querySelector('.foto-luz')) { var s = document.createElement('span'); s.className = 'foto-luz'; fi.appendChild(s); }
  });
  tabs.forEach(function (t) {
    var c = t.getAttribute('data-filtro');
    var n = c === 'todos' ? fotos.length : fotos.filter(function (f) { return f.getAttribute('data-cat') === c; }).length;
    var em = document.createElement('em'); em.className = 'aba-n'; em.textContent = n; t.appendChild(em);
  });
  function posicionar(animar) {
    var sel = tabs.filter(function (t) { return t.getAttribute('aria-selected') === 'true'; })[0];
    if (!sel || !pill) return;
    if (!animar) { pill.style.transition = 'none'; }
    pill.style.width = sel.offsetWidth + 'px';
    pill.style.transform = 'translate3d(' + sel.offsetLeft + 'px,' + (sel.offsetTop - 0) + 'px,0)';
    pill.style.top = '0px';
    if (!animar) { void pill.offsetWidth; pill.style.transition = ''; }
  }
  var contagem = 0;
  function contar(para) {
    if (!nEl) return;
    var de = parseInt(nEl.textContent, 10) || 0, ini = null;
    cancelAnimationFrame(contagem);
    function passo(t) {
      if (ini === null) ini = t;
      var p = Math.min(1, (t - ini) / 600), e = 1 - Math.pow(1 - p, 3);
      nEl.textContent = Math.round(de + (para - de) * e);
      if (p < 1) contagem = requestAnimationFrame(passo);
    }
    contagem = requestAnimationFrame(passo);
  }
  tabs.forEach(function (t) {
    t.addEventListener('click', function () {
      var c = t.getAttribute('data-filtro');
      setTimeout(function () {
        posicionar(true);
        var n = c === 'todos' ? fotos.length : fotos.filter(function (f) { return f.getAttribute('data-cat') === c; }).length;
        contar(n); if (tEl) tEl.textContent = nomes[c] || '';
        if (t.scrollIntoView && barra && barra.scrollWidth > barra.clientWidth) t.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
      }, 0);
    });
  });
  posicionar(false);
  window.addEventListener('load', function () { posicionar(false); });
  window.addEventListener('resize', function () { posicionar(false); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { posicionar(false); });

  /* ---------- Localização: status da casa ao vivo, dia de hoje, mapa e luz nos cartões ---------- */
  var HOR = { 0: [11.5, 22], 1: [17, 22], 2: [17, 22], 3: [17, 22], 4: [17, 22], 5: [11.5, 23], 6: [11.5, 23] };
  function fmt(h) { var m = Math.round((h % 1) * 60), hh = Math.floor(h); return hh + 'h' + (m ? (m < 10 ? '0' + m : m) : ''); }
  function agora() {
    var d = new Date(), dia = d.getDay(), h = d.getHours() + d.getMinutes() / 60;
    try {
      var p = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Bahia', weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(d), m = {};
      p.forEach(function (x) { m[x.type] = x.value; });
      dia = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(m.weekday);
      h = (parseInt(m.hour, 10) % 24) + parseInt(m.minute, 10) / 60;
    } catch (e) {}
    return { dia: dia, h: h };
  }
  var st = document.getElementById('statusLoja');
  function atualizar() {
    var a = agora(), j = HOR[a.dia];
    Array.prototype.forEach.call(document.querySelectorAll('li[data-dias]'), function (li) {
      li.classList.toggle('hoje', li.getAttribute('data-dias').split(',').indexOf(String(a.dia)) > -1);
    });
    var st2 = document.getElementById('statusRodape');
    if (!st) return;
    var b = st.querySelector('b');
    if (a.h >= j[0] && a.h < j[1]) { st.className = 'loja-status aberto'; b.textContent = 'Aberto agora · até ' + fmt(j[1]); }
    else {
      st.className = 'loja-status fechado';
      if (a.h < j[0]) b.textContent = 'Fechado · abre hoje às ' + fmt(j[0]);
      else { var n = HOR[(a.dia + 1) % 7]; b.textContent = 'Fechado · abre amanhã às ' + fmt(n[0]); }
    }
  }
  function _copiaStatus() { var r = document.getElementById('statusRodape'); if (r && st) { r.className = st.className; r.innerHTML = st.innerHTML; } }
  atualizar(); _copiaStatus(); setInterval(function () { atualizar(); _copiaStatus(); }, 60000);

  var mapa = document.getElementById('mapa'), toque = document.getElementById('mapaToque');
  if (mapa) {
    function ativar() { mapa.classList.add('ativo'); }
    mapa.addEventListener('click', ativar);
    if (toque) toque.addEventListener('click', ativar);
    mapa.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') mapa.classList.remove('ativo'); });
    document.addEventListener('touchstart', function (e) { if (!mapa.contains(e.target)) mapa.classList.remove('ativo'); }, { passive: true });
  }
  if (window.matchMedia('(hover:hover) and (pointer:fine)').matches) {
    Array.prototype.forEach.call(document.querySelectorAll('.info'), function (c) {
      var raf = 0, p = null;
      c.addEventListener('pointermove', function (e) {
        p = e; if (raf) return;
        raf = requestAnimationFrame(function () { raf = 0; var r = c.getBoundingClientRect(); c.style.setProperty('--mx', ((p.clientX - r.left) / r.width * 100).toFixed(1) + '%'); c.style.setProperty('--my', ((p.clientY - r.top) / r.height * 100).toFixed(1) + '%'); });
      });
    });
  }
})();

/* marca do cabeçalho só aparece depois da capa */
(function () {
  var h = document.getElementById('capa');
  function t() { document.body.classList.toggle('passou-capa', h ? window.scrollY > h.offsetHeight * 0.7 : true); }
  window.addEventListener('scroll', t, { passive: true }); t();
})();

/* pílula deslizante do menu + luz que segue o mouse no cabeçalho */
(function () {
  var nav = document.getElementById('nav'), pill = document.getElementById('navPill'), hd = document.querySelector('.site-header');
  if (!nav || !pill || !hd) return;
  var links = [].slice.call(nav.querySelectorAll('a:not(.btn)'));
  function vai(a) { if (!a) { pill.style.opacity = 0; return; } pill.style.left = a.offsetLeft + 'px'; pill.style.width = a.offsetWidth + 'px'; pill.style.opacity = 1; }
  function ativo() { return nav.querySelector('a.ativo'); }
  links.forEach(function (a) {
    a.addEventListener('mouseenter', function () { vai(a); });
  });
  nav.addEventListener('mouseleave', function () { vai(ativo()); });
  setInterval(function () { if (!nav.matches(':hover')) vai(ativo()); }, 400);
  hd.addEventListener('mousemove', function (e) { hd.style.setProperty('--hx', e.clientX + 'px'); });
})();

/* trilho de rolagem: orbe que desce, fio que preenche e pontos das seções */
(function () {
  var tr = document.getElementById('trilho'); if (!tr) return;
  var orbe = document.getElementById('trOrbe'), fill = document.getElementById('trFill');
  var pts = [].slice.call(tr.querySelectorAll('.tr-ponto')), alvos = pts.map(function (p) { return document.getElementById(p.getAttribute('data-alvo')); });
  var H = 0, cur = 0, alvoP = 0, tops = [];
  function medir() {
    H = tr.clientHeight; var tot = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    tops = alvos.map(function (a) { return a ? Math.min(1, Math.max(0, (a.getBoundingClientRect().top + scrollY) / tot)) : 0; });
    pts.forEach(function (p, i) { p.style.top = (tops[i] * 100) + '%'; });
  }
  function lido() { var tot = Math.max(1, document.documentElement.scrollHeight - innerHeight); alvoP = Math.min(1, Math.max(0, scrollY / tot)); }
  function loop() {
    cur += (alvoP - cur) * 0.14;
    var y = cur * H;
    orbe.style.transform = 'translate3d(0,' + y + 'px,0)';
    fill.style.height = y + 'px';
    var ativo = 0; for (var i = 0; i < tops.length; i++) { if (cur >= tops[i] - 0.02) ativo = i; }
    pts.forEach(function (p, i) { p.classList.toggle('on', i <= ativo && cur > 0.001 || i === 0); });
    requestAnimationFrame(loop);
  }
  pts.forEach(function (p, i) {
    p.addEventListener('click', function () {
      var a = alvos[i]; if (!a) return;
      if (window.__lenis) window.__lenis.scrollTo(i === 0 ? 0 : a, { offset: -70 });
      else window.scrollTo({ top: i === 0 ? 0 : a.getBoundingClientRect().top + scrollY - 70, behavior: 'smooth' });
    });
  });
  addEventListener('scroll', lido, { passive: true }); addEventListener('resize', function () { medir(); lido(); });
  addEventListener('load', function () { medir(); lido(); }); setInterval(medir, 2500);
  medir(); lido(); loop();
})();

/* Experiência: camadas de fundo animadas */
(function () {
  var s = document.getElementById('experiencia'); if (!s || s.querySelector('.exp-fx')) return;
  var d = document.createElement('div'); d.className = 'exp-fx'; d.setAttribute('aria-hidden', 'true');
  var h = '<i class="aur a1"></i><i class="aur a2"></i><i class="aur a3"></i><i class="anel-g"></i><i class="anel-g b"></i><i class="feixe"></i><i class="feixe f2"></i>';
  for (var k = 0; k < 16; k++) h += '<i class="fag" style="left:' + (k * 6.2 + 2) + '%;animation-delay:' + (-k * 0.9) + 's;animation-duration:' + (8 + (k % 5) * 1.6) + 's"></i>';
  d.innerHTML = h; s.insertBefore(d, s.firstChild);
})();

/* ===== Galeria do Parque Infantil ===== */
(function () {
  var fotos = [
    ['ph-parque-26', 'O parquinho colorido'], ['ph-parque-08', 'Diversão na hora de esperar a pizza'], ['ph-parque-09', 'Cozinha de brinquedo'],
    ['ph-parque-14', 'Pebolim da turma'], ['ph-parque-12', 'Encontro com o herói'], ['ph-parque-11', 'Festa na Cantina'],
    ['ph-parque-15', 'Pizza com as crianças'], ['ph-parque-16', 'Mão na massa'], ['ph-parque-07', 'Amigas em festa'], ['ph-parque-17', 'Rede e brincadeira']
  ];
  var conjuntos = {
    kids: { titulo: 'Parque Infantil Gratuito', fotos: fotos.map(function (f) { return ['img/site/' + f[0] + '.webp', f[1]]; }) },
    forno: { titulo: 'Forno à Lenha', fotos: [
      ['img/site/ph-pizza-05.webp', 'Margherita, direto do forno'], ['img/site/ph-pizza-03.webp', 'Calabresa com catupiry'],
      ['img/site/ph-pizza-04.webp', 'Cremosa Fiamma'], ['img/site/ph-pizza-06.webp', 'Prestígio']] }
  };
  var g = document.createElement('div'); g.className = 'kg'; g.id = 'kidsGal'; g.hidden = true;
  g.setAttribute('role', 'dialog'); g.setAttribute('aria-modal', 'true'); g.setAttribute('aria-label', 'Fotos do parque infantil');
  g.innerHTML = '<div class="kg-fundo"></div><div class="kg-amb" id="kgAmb"></div><div class="kg-fx" aria-hidden="true">' + (function () { var s = '<i class="b1"></i><i class="b2"></i><i class="b3"></i>'; for (var q = 0; q < 26; q++) s += '<u style="--q:' + q + '"></u>'; return s; })() + '</div><button class="kg-x" type="button" aria-label="Fechar">&times;</button>' +
    '<div class="kg-topo"><span>Parque Infantil Gratuito</span><b id="kgConta"></b></div>' +
    '<button class="kg-seta kg-a" type="button" aria-label="Anterior">&#10094;</button><button class="kg-seta kg-p" type="button" aria-label="Próxima">&#10095;</button>' +
    '<figure class="kg-fig"><img id="kgImg" alt=""><figcaption id="kgLeg"></figcaption></figure>' +
    '<div class="kg-tiras" id="kgTiras"></div>';
  document.body.appendChild(g);
  var amb = g.querySelector('#kgAmb'), img = g.querySelector('#kgImg'), leg = g.querySelector('#kgLeg'), conta = g.querySelector('#kgConta'), tiras = [], lista = conjuntos.kids.fotos, tit = g.querySelector('.kg-topo span');
  function carrega(c) {
    lista = conjuntos[c].fotos; tit.textContent = conjuntos[c].titulo;
    var box = g.querySelector('#kgTiras'); box.innerHTML = lista.map(function (f, k) { return '<button type="button" data-i="' + k + '" aria-label="Foto ' + (k + 1) + '"><img src="' + f[0] + '" alt="" loading="lazy" decoding="async"></button>'; }).join('');
    tiras = [].slice.call(box.querySelectorAll('button'));
    tiras.forEach(function (t) { t.addEventListener('click', function () { parar(); ir(+t.getAttribute('data-i')); }); });
  }
  var i = 0, foco = null, auto = null;
  function ir(n) {
    i = (n + lista.length) % lista.length;
    img.classList.remove('entra'); void img.offsetWidth;
    amb.style.backgroundImage = 'url("' + lista[i][0] + '")'; amb.classList.remove('troca'); void amb.offsetWidth; amb.classList.add('troca');
    img.src = lista[i][0]; img.alt = lista[i][1]; img.classList.add('entra');
    leg.textContent = lista[i][1]; conta.textContent = (i + 1) + ' / ' + lista.length;
    tiras.forEach(function (t, k) { t.classList.toggle('on', k === i); });
    var on = tiras[i]; if (on && on.scrollIntoView) { try { g.querySelector('#kgTiras').scrollTo({ left: on.offsetLeft - 120, behavior: 'smooth' }); } catch (e) {} }
  }
  function abrir(el, c, n) {
    carrega(c || 'kids'); foco = el; g.hidden = false; requestAnimationFrame(function () { g.classList.add('aberto'); });
    document.body.classList.add('travado'); if (window.__lenis) window.__lenis.stop();
    ir(n || 0); clearInterval(auto); auto = setInterval(function () { ir(i + 1); }, 4500);
    g.querySelector('.kg-x').focus();
  }
  function fechar() {
    g.classList.remove('aberto'); clearInterval(auto);
    setTimeout(function () { g.hidden = true; }, 300);
    document.body.classList.remove('travado'); if (window.__lenis) window.__lenis.start();
    if (foco && foco.focus) foco.focus();
  }
  function parar() { clearInterval(auto); }
  g.querySelector('.kg-x').addEventListener('click', fechar);
  g.querySelector('.kg-fundo').addEventListener('click', fechar);
  g.querySelector('.kg-a').addEventListener('click', function () { parar(); ir(i - 1); });
  g.querySelector('.kg-p').addEventListener('click', function () { parar(); ir(i + 1); });
  document.addEventListener('keydown', function (e) {
    if (g.hidden) return;
    if (e.key === 'Escape') fechar(); else if (e.key === 'ArrowLeft') { parar(); ir(i - 1); } else if (e.key === 'ArrowRight') { parar(); ir(i + 1); }
  });
  var tx = null;
  g.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; }, { passive: true });
  g.addEventListener('touchend', function (e) { if (tx === null) return; var dx = e.changedTouches[0].clientX - tx; if (Math.abs(dx) > 50) { parar(); ir(i + (dx < 0 ? 1 : -1)); } tx = null; });

  // gatilhos: item da barra da capa e botão no cartão Kids
  [].slice.call(document.querySelectorAll('.hero-dif li')).forEach(function (li) {
    var t = li.textContent, set = /Parque Infantil/i.test(t) ? 'kids' : /Forno/i.test(t) ? 'forno' : /Manobrista/i.test(t) ? 'fim' : null;
    if (!set) return;
    li.classList.add('abre-galeria'); li.setAttribute('role', 'button'); li.setAttribute('tabindex', '0');
    li.setAttribute('aria-label', set === 'fim' ? 'Ir para o fim da página' : 'Ver fotos: ' + t.trim());
    li.insertAdjacentHTML('beforeend', '<em class="ver-fotos">' + (set === 'fim' ? 'Ver no fim' : 'Ver fotos') + '</em>');
    function vai() {
      if (set !== 'fim') { abrir(li, set); return; }
      var r = document.getElementById('rodape');
      if (window.__lenis) window.__lenis.scrollTo(document.documentElement.scrollHeight, { duration: 2.2 });
      else window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' });
    }
    li.addEventListener('click', vai);
    li.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); vai(); } });
  });
  [].slice.call(document.querySelectorAll('[data-abre-kids]')).forEach(function (b) {
    b.addEventListener('click', function () { abrir(b, 'kids', parseInt(b.getAttribute('data-abre-kids'), 10) || 0); });
  });
  var h3 = [].slice.call(document.querySelectorAll('#kids-rodizio h3')).filter(function (h) { return /Parque Infantil/i.test(h.textContent); })[0];
  if (h3) {
    var card = h3.closest('.cartao') || h3.parentNode, b = document.createElement('button');
    b.type = 'button'; b.className = 'btn btn-contorno btn-ver-fotos'; b.textContent = 'Ver fotos do parquinho';
    b.addEventListener('click', function () { abrir(b); }); card.appendChild(b);
  }
})();

/* fundos animados dos 3 cartões */
(function () {
  var cs = [].slice.call(document.querySelectorAll('#kids-rodizio .cartao'));
  cs.forEach(function (c, n) {
    if (c.querySelector('.cfx')) return;
    var d = document.createElement('div'); d.className = 'cfx cfx-' + (n + 1); d.setAttribute('aria-hidden', 'true');
    var h = '<i class="luz l1"></i><i class="luz l2"></i><i class="varre"></i>';
    for (var k = 0; k < 14; k++) h += '<b style="--k:' + k + '"></b>';
    d.innerHTML = h; c.insertBefore(d, c.firstChild);
  });
})();

/* emblema: inclina em 3D seguindo o mouse */
(function () {
  var e = document.querySelector('#cantina .emblema'); if (!e || !matchMedia('(hover:hover) and (pointer:fine)').matches) return;
  var s = e.querySelector('.em-escudo'), alvo = [0, 0], cur = [0, 0], on = false;
  window.addEventListener('mousemove', function (ev) {
    var r = e.getBoundingClientRect(); if (r.bottom < -200 || r.top > innerHeight + 200) { on = false; return; } on = true;
    var dx = (ev.clientX - (r.left + r.width / 2)) / 400, dy = (ev.clientY - (r.top + r.height / 2)) / 400;
    alvo = [Math.max(-1, Math.min(1, dx)) * 28, Math.max(-1, Math.min(1, dy)) * -22];
  }, { passive: true });
  (function loop() { cur[0] += (alvo[0] - cur[0]) * .1; cur[1] += (alvo[1] - cur[1]) * .1; s.style.transform = 'rotateY(' + cur[0].toFixed(2) + 'deg) rotateX(' + cur[1].toFixed(2) + 'deg)'; requestAnimationFrame(loop); })();
})();

/* rodapé: luz que segue o mouse */
(function () {
  var r = document.getElementById('rodape'); if (!r || !matchMedia('(hover:hover) and (pointer:fine)').matches) return;
  r.addEventListener('mousemove', function (e) { var b = r.getBoundingClientRect(); r.style.setProperty('--mx', (e.clientX - b.left) + 'px'); r.style.setProperty('--my', (e.clientY - b.top) + 'px'); }, { passive: true });
})();

/* luz que segue o mouse em todas as seções (igual ao rodapé) */
(function () {
  if (!matchMedia('(hover:hover) and (pointer:fine)').matches) return;
  [].slice.call(document.querySelectorAll('section.secao')).forEach(function (s) {
    if (s.querySelector('.luz-mouse')) return;
    var l = document.createElement('div'); l.className = 'luz-mouse'; l.setAttribute('aria-hidden', 'true'); s.insertBefore(l, s.firstChild);
    s.addEventListener('mousemove', function (e) { var b = s.getBoundingClientRect(); l.style.setProperty('--mx', (e.clientX - b.left) + 'px'); l.style.setProperty('--my', (e.clientY - b.top) + 'px'); }, { passive: true });
  });
})();

/* vídeos em molduras: só tocam quando visíveis (leve no celular) */
(function () {
  var vs = document.querySelectorAll('.vd-moldura video');
  if (!vs.length) return;
  if (!('IntersectionObserver' in window)) return;
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      var v = e.target;
      if (e.isIntersecting) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else { v.pause(); }
    });
  }, { threshold: 0.01, rootMargin: '250px 0px' });
  vs.forEach(function (v) { v.muted = true; v.preload = 'none'; v.removeAttribute('autoplay'); io.observe(v); });
})();


/* confete ao entrar no parque + ampliar fotos (.lb-img) */
(function () {
  var secs = document.querySelectorAll('.pq, .pk-hero');
  if ('IntersectionObserver' in window && secs.length) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('vis'); io.unobserve(e.target); } });
    }, { threshold: 0.25 });
    secs.forEach(function (x) { io.observe(x); });
  }
  var imgs = document.querySelectorAll('.lb-img');
  if (!imgs.length) return;
  var lb = document.createElement('div'); lb.className = 'fz'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-label', 'Foto ampliada');
  lb.innerHTML = '<button type="button" aria-label="Fechar">&times;</button><img alt="">';
  document.body.appendChild(lb);
  var li = lb.querySelector('img');
  function fechar() { lb.classList.remove('on'); li.removeAttribute('src'); }
  imgs.forEach(function (im) { im.addEventListener('click', function () { li.src = im.src; li.alt = im.alt; lb.classList.add('on'); }); });
  lb.addEventListener('click', fechar);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') fechar(); });
})();

/* ===== faixas de fotos: rolagem lenta automática + arrastar/deslizar ===== */
(function(){
  var faixas=document.querySelectorAll('.mq');
  if(!faixas.length) return;
  var reduz=document.documentElement.classList.contains('reduz');
  faixas.forEach(function(el,idx){
    var rev=el.classList.contains('rev'), vel=(rev?-1:1)*(idx%2?22:26); // px/s, bem devagar
    var pos=0, ult=0, pausa=0, vis=false, arr=false, x0=0, p0=0, moveu=0;
    function meio(){return el.scrollWidth/2;}
    function ini(){ if(rev) el.scrollLeft=meio()-1; pos=el.scrollLeft; }
    ini(); window.addEventListener('load',ini);
    new IntersectionObserver(function(e){vis=e[0].isIntersecting;},{rootMargin:'100px'}).observe(el);
    function pausar(ms){pausa=performance.now()+ms;}
            el.addEventListener('pointerdown',function(e){arr=true;x0=e.clientX;p0=el.scrollLeft;moveu=0;pausar(1e9);if(e.pointerType==='mouse'){el.classList.add('arrasta');try{el.setPointerCapture(e.pointerId);}catch(_){}}});
    el.addEventListener('pointermove',function(e){if(!arr||e.pointerType!=='mouse')return;moveu=Math.abs(e.clientX-x0);el.scrollLeft=p0-(e.clientX-x0);});
    function solta(e){if(!arr)return;arr=false;el.classList.remove('arrasta');pausar(e&&e.pointerType==='mouse'?600:1800);}
    el.addEventListener('pointerup',solta);el.addEventListener('pointercancel',solta);
    el.addEventListener('wheel',function(){pausar(1800);},{passive:true});
    el.addEventListener('touchstart',function(){pausar(1e9);},{passive:true});
    el.addEventListener('touchend',function(){pausar(1800);},{passive:true});
    el.addEventListener('scroll',function(){
      var m=meio(); if(el.scrollLeft>=m){el.scrollLeft-=m;} else if(el.scrollLeft<=0&&m>0){el.scrollLeft+=m;}
      pos=el.scrollLeft;
    },{passive:true});
    function loop(t){
      requestAnimationFrame(loop);
      var dt=Math.min((t-ult)/1000,0.1); ult=t;
      if(!vis||t<pausa||document.hidden) return;
      var m=meio(); pos+=vel*dt;
      if(pos>=m)pos-=m; if(pos<0)pos+=m;
      el.scrollLeft=pos;
    }
    requestAnimationFrame(loop);
  });
})();

/* ===== Aberto/Fechado em tempo real (independente do resto; corrige relógio errado do aparelho quando possível) ===== */
(function(){
  var HOR={0:[11.5,22],1:[17,22],2:[17,22],3:[17,22],4:[17,22],5:[11.5,23],6:[11.5,23]};
  var off=0; // diferença entre hora real (servidor) e relógio do aparelho
  function fmt(h){var m=Math.round((h%1)*60),hh=Math.floor(h);return hh+'h'+(m?(m<10?'0'+m:m):'');}
  function horaLocal(){
    var d=new Date(Date.now()+off),dia=d.getUTCDay(),h=d.getUTCHours()+d.getUTCMinutes()/60;
    try{
      var p=new Intl.DateTimeFormat('en-US',{timeZone:'America/Bahia',weekday:'short',hour:'numeric',minute:'numeric',hour12:false}).formatToParts(d),m={};
      p.forEach(function(x){m[x.type]=x.value;});
      dia=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(m.weekday);
      h=(parseInt(m.hour,10)%24)+parseInt(m.minute,10)/60;
    }catch(e){ d=new Date(Date.now()+off-3*3600*1000); dia=d.getUTCDay(); h=d.getUTCHours()+d.getUTCMinutes()/60; }
    return {dia:dia,h:h};
  }
  function texto(a){
    var j=HOR[a.dia];
    if(a.h>=j[0]&&a.h<j[1]) return {ok:true,t:'Aberto agora · até '+fmt(j[1])};
    if(a.h<j[0]) return {ok:false,t:'Fechado · abre hoje às '+fmt(j[0])};
    var n=HOR[(a.dia+1)%7]; return {ok:false,t:'Fechado · abre amanhã às '+fmt(n[0])};
  }
  function aplicar(){
    try{
      var a=horaLocal(),r=texto(a);
      ['statusLoja','statusRodape'].forEach(function(id){
        var el=document.getElementById(id); if(!el) return;
        el.className='loja-status '+(r.ok?'aberto':'fechado');
        el.innerHTML='<i></i><b>'+r.t+'</b>';
      });
      Array.prototype.forEach.call(document.querySelectorAll('li[data-dias]'),function(li){
        li.classList.toggle('hoje',li.getAttribute('data-dias').split(',').indexOf(String(a.dia))>-1);
      });
    }catch(e){}
  }
  aplicar();
  setInterval(aplicar,30000);
  document.addEventListener('visibilitychange',function(){if(!document.hidden)aplicar();});
  // hora real pelo cabeçalho "Date" do servidor (só funciona com o site hospedado)
  try{
    if(/^https?:/.test(location.protocol)&&window.fetch){
      var t0=Date.now();
      fetch(location.pathname||'/',{method:'HEAD',cache:'no-store'}).then(function(r){
        var s=r.headers.get('date'); if(!s) return;
        var srv=new Date(s).getTime(); if(isNaN(srv)) return;
        off=srv+(Date.now()-t0)/2-Date.now(); aplicar();
      }).catch(function(){});
    }
  }catch(e){}
})();


/* ===== Capa: só a 1ª imagem carrega de imediato; as outras entram depois que a página abre ===== */
(function () {
  function liberar() {
    document.querySelectorAll('img[data-src]').forEach(function (im) { im.src = im.getAttribute('data-src'); im.removeAttribute('data-src'); });
  }
  if (document.readyState === 'complete') setTimeout(liberar, 1200);
  else window.addEventListener('load', function () { setTimeout(liberar, 1200); });
})();
