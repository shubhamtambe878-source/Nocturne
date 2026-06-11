/* ============ NOCTURNE — scroll engine ============ */
(function () {
  'use strict';

  /* ---------- Lenis smooth scroll ---------- */
  var lenis = null;
  var scrollVel = 0;
  if (window.Lenis) {
    lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 1.0 });
    lenis.on('scroll', function (e) { scrollVel = e.velocity || 0; });
    window.__lenis = lenis;
  }

  /* ---------- preloader: wait for images ---------- */
  var loader = document.getElementById('loader');
  var loaderFill = document.getElementById('loaderFill');
  var loaderPct = document.getElementById('loaderPct');
  var imgs = Array.prototype.slice.call(document.images);
  var loaded = 0, total = Math.max(imgs.length, 1);

  function pct(p) {
    loaderFill.style.width = p + '%';
    loaderPct.textContent = (p < 10 ? '0' : '') + p;
  }
  function done() {
    pct(100);
    setTimeout(function () { loader.classList.add('done'); }, 350);
  }
  function tick() {
    loaded++;
    pct(Math.round((loaded / total) * 100));
    if (loaded >= total) done();
  }
  if (imgs.length === 0) done();
  imgs.forEach(function (im) {
    if (im.complete) { tick(); }
    else { im.addEventListener('load', tick); im.addEventListener('error', tick); }
  });
  setTimeout(done, 6000); // never trap the visitor

  /* ---------- particle warp canvas ---------- */
  var canvas = document.getElementById('space');
  var ctx = canvas.getContext('2d');
  var W = 0, H = 0, DPR = Math.min(window.devicePixelRatio || 1, 2);
  var mouseX = 0, mouseY = 0;

  function resize() {
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * DPR; canvas.height = H * DPR;
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);
  window.addEventListener('mousemove', function (e) {
    mouseX = (e.clientX / W - 0.5);
    mouseY = (e.clientY / H - 0.5);
  });

  var COUNT = Math.min(550, Math.floor(W * H / 2800));
  var stars = [];
  function spawn(s) {
    s.x = (Math.random() * 2 - 1) * W;
    s.y = (Math.random() * 2 - 1) * H;
    s.z = Math.random() * 1400 + 100;
    s.blue = Math.random() < 0.35;
    return s;
  }
  for (var i = 0; i < COUNT; i++) stars.push(spawn({ pz: 0 }));

  var warp = 0; // eased speed responding to scroll velocity

  function drawSpace() {
    ctx.clearRect(0, 0, W, H);

    // ambient central beam
    var beam = ctx.createLinearGradient(W / 2 - 140, 0, W / 2 + 140, 0);
    beam.addColorStop(0, 'rgba(138,184,255,0)');
    beam.addColorStop(0.5, 'rgba(138,184,255,0.035)');
    beam.addColorStop(1, 'rgba(138,184,255,0)');
    ctx.fillStyle = beam;
    ctx.fillRect(W / 2 - 140, 0, 280, H);

    var target = 2.2 + Math.min(Math.abs(scrollVel) * 1.6, 38);
    warp += (target - warp) * 0.06;

    var cx = W / 2 + mouseX * -40;
    var cy = H / 2 + mouseY * -30;

    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      s.pz = s.z;
      s.z -= warp;
      if (s.z < 1) { spawn(s); s.pz = s.z; continue; }

      var k = 320 / s.z, pk = 320 / s.pz;
      var x = cx + s.x * k, y = cy + s.y * k;
      var px = cx + s.x * pk, py = cy + s.y * pk;
      if (x < -50 || x > W + 50 || y < -50 || y > H + 50) { spawn(s); continue; }

      var a = Math.min(1, (1400 - s.z) / 1400) * 0.85;
      ctx.strokeStyle = s.blue
        ? 'rgba(138,184,255,' + a + ')'
        : 'rgba(233,237,245,' + a * 0.8 + ')';
      ctx.lineWidth = Math.min(2, k * 1.1);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(x, y);
      ctx.stroke();
    }
  }

  /* ---------- hero scrub ---------- */
  var hero = document.getElementById('hero');
  var heroCopy = document.querySelector('.hero-copy');
  var heroCar = document.getElementById('heroCar');

  function clamp01(v) { return Math.max(0, Math.min(1, v)); }

  function heroScrub() {
    var rect = hero.getBoundingClientRect();
    var p = clamp01(-rect.top / (rect.height - window.innerHeight));

    // copy: holds, then lifts away
    var cOut = clamp01(p / 0.42);
    heroCopy.style.opacity = String(1 - cOut);
    heroCopy.style.transform = 'translateY(' + (-cOut * 110) + 'px) scale(' + (1 - cOut * 0.06) + ')';

    // car: emerges from black, scales to presence, then settles
    var cIn = clamp01((p - 0.18) / 0.4);
    var settle = clamp01((p - 0.7) / 0.3);
    heroCar.style.opacity = String(cIn);
    heroCar.style.transform =
      'scale(' + (0.78 + cIn * 0.22) + ') translateY(' + ((1 - cIn) * 90 - settle * 30) + 'px)';
    var img = heroCar.querySelector('img');
    img.style.filter = 'brightness(' + (0.45 + cIn * 0.45) + ') contrast(1.08) saturate(.9)';
  }

  /* ---------- spine progress + node lighting ---------- */
  var spineWrap = document.getElementById('spineWrap');
  var spineFill = document.getElementById('spineFill');
  var exhibits = Array.prototype.slice.call(document.querySelectorAll('.exhibit'));

  function spineScrub() {
    var rect = spineWrap.getBoundingClientRect();
    var vh = window.innerHeight;
    var p = clamp01((vh * 0.62 - rect.top) / rect.height);
    spineFill.style.height = (p * 100) + '%';

    var lineY = rect.top + p * rect.height;
    exhibits.forEach(function (ex) {
      var r = ex.getBoundingClientRect();
      var mid = r.top + r.height / 2;
      ex.classList.toggle('lit', lineY >= mid - 30);
    });
  }

  /* ---------- rAF loop ---------- */
  function raf(time) {
    if (lenis) lenis.raf(time);
    drawSpace();
    heroScrub();
    spineScrub();
    scrollVel *= 0.96;
    requestAnimationFrame(raf);
  }
  requestAnimationFrame(raf);

  /* ---------- reveal on scroll ---------- */
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) { en.target.classList.add('vis'); io.unobserve(en.target); }
    });
  }, { threshold: 0.18 });
  document.querySelectorAll('.reveal').forEach(function (el) { io.observe(el); });

  /* ---------- dossier open/close ---------- */
  document.querySelectorAll('.card').forEach(function (card) {
    function toggle() {
      var was = card.classList.contains('open');
      document.querySelectorAll('.card.open').forEach(function (c) {
        c.classList.remove('open');
        c.querySelector('.open-cue').textContent = '+ OPEN DOSSIER';
      });
      if (!was) {
        card.classList.add('open');
        card.querySelector('.open-cue').textContent = '— CLOSE';
      }
    }
    card.addEventListener('click', toggle);
    card.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
    });
  });

  /* ---------- text scramble on hover ---------- */
  var CHARS = '!<>-_\\/[]{}—=+*^?#________';
  document.querySelectorAll('.scramble').forEach(function (el) {
    var original = el.getAttribute('data-text');
    var frame = null;
    el.addEventListener('mouseenter', function () {
      var it = 0;
      cancelAnimationFrame(frame);
      (function step() {
        el.textContent = original.split('').map(function (ch, idx) {
          if (ch === ' ') return ' ';
          if (idx < it / 2.5) return ch;
          return CHARS[Math.floor(Math.random() * CHARS.length)];
        }).join('');
        it++;
        if (it / 2.5 < original.length) frame = requestAnimationFrame(step);
        else el.textContent = original;
      })();
    });
  });

  /* ---------- counters ---------- */
  var cio = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      cio.unobserve(en.target);
      var el = en.target, end = parseInt(el.getAttribute('data-count'), 10);
      var t0 = null;
      (function anim(t) {
        if (!t0) t0 = t;
        var p = Math.min((t - t0) / 1400, 1);
        var ease = 1 - Math.pow(1 - p, 3);
        el.textContent = String(Math.round(end * ease)).padStart(2, '0');
        if (p < 1) requestAnimationFrame(anim);
      })(performance.now());
    });
  }, { threshold: 0.6 });
  document.querySelectorAll('[data-count]').forEach(function (el) { cio.observe(el); });

  /* ---------- custom cursor ---------- */
  var dot = document.getElementById('cursorDot');
  var ring = document.getElementById('cursorRing');
  var rx = -100, ry = -100, tx = -100, ty = -100;
  window.addEventListener('mousemove', function (e) {
    tx = e.clientX; ty = e.clientY;
    dot.style.left = tx + 'px'; dot.style.top = ty + 'px';
  });
  (function cursorLoop() {
    rx += (tx - rx) * 0.16; ry += (ty - ry) * 0.16;
    ring.style.left = rx + 'px'; ring.style.top = ry + 'px';
    requestAnimationFrame(cursorLoop);
  })();
  document.querySelectorAll('a, .card').forEach(function (el) {
    el.addEventListener('mouseenter', function () { document.body.classList.add('hovering'); });
    el.addEventListener('mouseleave', function () { document.body.classList.remove('hovering'); });
  });

  /* ---------- anchor links through Lenis ---------- */
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var target = document.querySelector(a.getAttribute('href'));
      if (target && lenis) { e.preventDefault(); lenis.scrollTo(target, { offset: 0, duration: 1.6 }); }
    });
  });
})();
