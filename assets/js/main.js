/* ============================================================
   Mariana Cordero · Psiconutrición — interacciones
   ------------------------------------------------------------
   · Configuración (WhatsApp)
   · Header con sombra al hacer scroll
   · Menú móvil
   · Aparición progresiva de secciones
   · Enlace activo según la sección visible
   · Acordeón de preguntas (uno abierto a la vez)
   · Botones de plan → preselección en el formulario
   · Formulario → mensaje prellenado de WhatsApp
   ============================================================ */

(function () {
  'use strict';

  /* ── Configuración ───────────────────────────────────────
     Cambia aquí el número de WhatsApp (formato internacional,
     sólo dígitos: 52 + LADA + número).                        */
  var WHATSAPP = '525500000000';

  var $  = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  /* ── Header ─────────────────────────────────────────────── */
  var header = $('#header');
  var onScroll = function () {
    header.classList.toggle('is-stuck', window.scrollY > 12);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ── Menú móvil ─────────────────────────────────────────── */
  var nav = $('#nav');
  var toggle = $('#navToggle');

  var closeNav = function () {
    nav.classList.remove('is-open');
    toggle.classList.remove('is-open');
    document.body.classList.remove('nav-open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Abrir menú');
  };

  toggle.addEventListener('click', function () {
    var open = nav.classList.toggle('is-open');
    toggle.classList.toggle('is-open', open);
    document.body.classList.toggle('nav-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
  });

  $$('a', nav).forEach(function (link) {
    link.addEventListener('click', closeNav);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeNav();
  });

  document.addEventListener('click', function (e) {
    if (!nav.classList.contains('is-open')) return;
    if (!nav.contains(e.target) && !toggle.contains(e.target)) closeNav();
  });

  /* ── Aparición progresiva ───────────────────────────────── */
  var reveals = $$('.reveal');

  reveals.forEach(function (el) {
    var delay = el.getAttribute('data-delay');
    if (delay) el.style.setProperty('--reveal-delay', delay + 'ms');
  });

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });

    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* ── Enlace activo del menú ─────────────────────────────── */
  var navLinks = $$('.nav__list a');
  var sections = navLinks
    .map(function (link) { return document.getElementById(link.getAttribute('href').slice(1)); })
    .filter(Boolean);

  if ('IntersectionObserver' in window && sections.length) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        navLinks.forEach(function (link) {
          link.classList.toggle('is-active', link.getAttribute('href') === '#' + entry.target.id);
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });

    sections.forEach(function (sec) { spy.observe(sec); });
  }

  /* ── Acordeón de preguntas ──────────────────────────────── */
  var faqItems = $$('#faqList .faq__item');
  faqItems.forEach(function (item) {
    item.addEventListener('toggle', function () {
      if (!item.open) return;
      faqItems.forEach(function (other) {
        if (other !== item) other.open = false;
      });
    });
  });

  /* ── Botones de plan → formulario ───────────────────────── */
  var planSelect = $('#plan');
  $$('[data-plan]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (!planSelect) return;
      var value = btn.getAttribute('data-plan');
      var match = $$('option', planSelect).some(function (opt) { return opt.value === value; });
      if (match) planSelect.value = value;
      window.setTimeout(function () { $('#nombre').focus({ preventScroll: true }); }, 700);
    });
  });

  /* ── Formulario → WhatsApp ──────────────────────────────── */
  var form = $('#contactForm');
  var errorBox = $('#formError');

  var showError = function (message, field) {
    errorBox.textContent = message;
    errorBox.hidden = false;
    if (field) {
      field.closest('.field').classList.add('has-error');
      field.focus();
    }
  };

  var clearErrors = function () {
    errorBox.hidden = true;
    errorBox.textContent = '';
    $$('.field.has-error', form).forEach(function (f) { f.classList.remove('has-error'); });
  };

  form.addEventListener('input', clearErrors);

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    clearErrors();

    var nombre   = $('#nombre').value.trim();
    var whatsapp = $('#whatsapp').value.trim();
    var email    = $('#email').value.trim();
    var plan     = $('#plan').value;
    var mensaje  = $('#mensaje').value.trim();

    if (nombre.length < 2) {
      return showError('Escribe tu nombre para poder saludarte bien.', $('#nombre'));
    }

    var digitos = whatsapp.replace(/\D/g, '');
    if (digitos.length < 10) {
      return showError('Revisa tu número de WhatsApp: necesito los 10 dígitos.', $('#whatsapp'));
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      return showError('Ese correo no parece válido. Puedes dejarlo vacío si prefieres.', $('#email'));
    }

    var texto = [
      'Hola Mariana, soy ' + nombre + '.',
      'Me interesa el acompañamiento en psiconutrición.',
      'Plan de interés: ' + plan + '.',
      'Mi WhatsApp: ' + digitos + (email ? ' · Correo: ' + email : ''),
      mensaje ? '\n' + mensaje : ''
    ].join('\n').trim();

    window.open('https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(texto), '_blank', 'noopener');
  });

  /* ── Año del footer ─────────────────────────────────────── */
  var year = $('#year');
  if (year) year.textContent = new Date().getFullYear();
})();
