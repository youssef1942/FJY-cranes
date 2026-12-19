/* FJY Overhead Cranes — main.js */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- menu + dropdowns ---------- */
  var menu = document.getElementById('menu');
  var burger = document.getElementById('burger');
  var ddButtons = Array.prototype.slice.call(document.querySelectorAll('.dd-btn'));

  function panelOf(btn) { return document.getElementById(btn.getAttribute('aria-controls')); }
  function closeAll(except) {
    ddButtons.forEach(function (b) {
      if (b === except) return;
      b.setAttribute('aria-expanded', 'false');
      panelOf(b).hidden = true;
    });
  }
  function closeMenu() {
    menu.classList.remove('open');
    burger.setAttribute('aria-expanded', 'false');
  }

  burger.addEventListener('click', function () {
    var open = menu.classList.toggle('open');
    burger.setAttribute('aria-expanded', String(open));
    if (!open) closeAll();
  });

  /* dropdowns open on hover (desktop with a mouse) and on click/tap (touch, keyboard, small screens) */
  var hoverMQ = window.matchMedia ? window.matchMedia('(min-width: 1101px) and (hover: hover)') : { matches: false };
  function openDD(btn) { closeAll(btn); panelOf(btn).hidden = false; btn.setAttribute('aria-expanded', 'true'); }
  function closeDD(btn) { panelOf(btn).hidden = true; btn.setAttribute('aria-expanded', 'false'); }

  ddButtons.forEach(function (btn) {
    var box = btn.parentNode;
    var timer = null;
    box.addEventListener('mouseenter', function () {
      if (!hoverMQ.matches) return;
      clearTimeout(timer);
      openDD(btn);
    });
    box.addEventListener('mouseleave', function () {
      if (!hoverMQ.matches) return;
      clearTimeout(timer);
      timer = setTimeout(function () { closeDD(btn); }, 280);
    });
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var isOpen = !panelOf(btn).hidden;
      if (hoverMQ.matches && isOpen) return;  /* already opened by hover: a click keeps it open */
      if (isOpen) closeDD(btn); else openDD(btn);
    });
  });

  document.addEventListener('click', function (e) {
    if (!e.target.closest('.dd')) closeAll();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closeAll(); closeMenu(); }
  });

  /* ---------- smooth scroll to sections and cards ---------- */
  function headerOffset() {
    var h = document.querySelector('.site-header');
    return (h ? h.getBoundingClientRect().height : 90) + 12;
  }
  Array.prototype.forEach.call(document.querySelectorAll('a[data-go]'), function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href').slice(1);
      var el = id === 'top' ? document.body : document.getElementById(id);
      if (!el) return;
      e.preventDefault();
      closeAll(); closeMenu();
      var y = id === 'top' ? 0 : el.getBoundingClientRect().top + window.pageYOffset - headerOffset();
      window.scrollTo({ top: y, behavior: reduceMotion ? 'auto' : 'smooth' });
      if (a.hasAttribute('data-flash')) {
        el.classList.add('flash');
        setTimeout(function () { el.classList.remove('flash'); }, 1800);
      }
    });
  });

  /* ---------- image slots: show the picture only if it loaded, otherwise keep the fallback ---------- */
  Array.prototype.forEach.call(document.querySelectorAll('img[data-slot]'), function (img) {
    function ok() { img.classList.add('ok'); }
    function bad() { if (img.parentNode) img.parentNode.removeChild(img); }
    img.addEventListener('load', ok);
    img.addEventListener('error', bad);
    if (img.complete) { img.naturalWidth > 0 ? ok() : bad(); }
  });

  /* ---------- animated counters ---------- */
  var counters = Array.prototype.slice.call(document.querySelectorAll('[data-count]'));

  function render(el, value) {
    el.textContent = (el.getAttribute('data-prefix') || '') + Math.round(value) + (el.getAttribute('data-suffix') || '');
  }
  function runCounter(el) {
    var target = parseFloat(el.getAttribute('data-count'));
    if (reduceMotion) { render(el, target); return; }
    var duration = 2000;
    var start = null;
    function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
    function frame(ts) {
      if (start === null) start = ts;
      var t = Math.min((ts - start) / duration, 1);
      render(el, target * easeOut(t));
      if (t < 1) requestAnimationFrame(frame);
    }
    render(el, 0);
    requestAnimationFrame(frame);
  }

  var statsEl = document.getElementById('stats');
  if (statsEl && counters.length) {
    var started = false;
    var go = function () {
      if (started) return;
      started = true;
      counters.forEach(runCounter);
    };
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        if (entries.some(function (en) { return en.isIntersecting; })) { go(); io.disconnect(); }
      }, { threshold: 0.35 });
      io.observe(statsEl);
    } else {
      go();
    }
  }

  /* ---------- copy buttons ---------- */
  function copyText(text, btn) {
    var original = btn.textContent;
    function done() { btn.textContent = 'تم النسخ'; setTimeout(function () { btn.textContent = original; }, 1400); }
    function fallback() {
      var t = document.createElement('textarea');
      t.value = text; t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select();
      try { document.execCommand('copy'); done(); } catch (err) { btn.textContent = 'حدد النص وانسخه'; }
      document.body.removeChild(t);
    }
    try { navigator.clipboard.writeText(text).then(done, fallback); } catch (err) { fallback(); }
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-copy]'), function (b) {
    b.addEventListener('click', function () { copyText(b.getAttribute('data-copy'), b); });
  });

  /* ---------- quote builder (opens a ready WhatsApp message) ---------- */
  var ids = ['q-name', 'q-service', 'q-type', 'q-cap', 'q-city', 'q-brand', 'q-note'];
  var f = {};
  ids.forEach(function (i) { f[i] = document.getElementById(i); });
  var preview = document.getElementById('q-preview');
  var send = document.getElementById('q-send');
  var form = document.getElementById('quote');

  function build() {
    var lines = ['السلام عليكم، أريد عرض سعر من شركة FJY.'];
    lines.push('الخدمة: ' + f['q-service'].value);
    if (f['q-type'].value !== 'غير محدد') lines.push('نوع الونش: ' + f['q-type'].value);
    if (f['q-cap'].value.trim()) lines.push('الحمولة: ' + f['q-cap'].value.trim() + ' طن');
    if (f['q-city'].value.trim()) lines.push('الموقع: ' + f['q-city'].value.trim());
    if (f['q-brand'].value !== 'بدون تفضيل') lines.push('الماركة المفضلة: ' + f['q-brand'].value);
    if (f['q-note'].value.trim()) lines.push('تفاصيل: ' + f['q-note'].value.trim());
    if (f['q-name'].value.trim()) lines.push('الاسم: ' + f['q-name'].value.trim());
    var msg = lines.join('\n');
    preview.textContent = msg;
    send.setAttribute('href', 'https://wa.me/201028884501?text=' + encodeURIComponent(msg));
    return msg;
  }
  ids.forEach(function (i) {
    f[i].addEventListener('input', build);
    f[i].addEventListener('change', build);
  });
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  document.getElementById('q-copy').addEventListener('click', function () { copyText(build(), this); });
  build();
})();
