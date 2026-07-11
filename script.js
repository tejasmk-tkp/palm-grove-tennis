/* ========================================
   PALM GROVES TENNIS ACADEMY — Scripts
   ======================================== */

document.addEventListener('DOMContentLoaded', function () {

  /* ---------- HEADER SCROLL STATE ---------- */
  const header = document.getElementById('header');
  let lastScroll = 0;

  function updateHeader() {
    if (window.scrollY > 60) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
    lastScroll = window.scrollY;
  }

  window.addEventListener('scroll', updateHeader, { passive: true });
  updateHeader(); // initial check

  /* ---------- MOBILE HAMBURGER ---------- */
  const hamburger = document.getElementById('hamburger');
  const nav = document.getElementById('nav');

  if (hamburger && nav) {
    hamburger.addEventListener('click', function () {
      hamburger.classList.toggle('active');
      nav.classList.toggle('open');
    });

    // Close nav on link click (mobile)
    nav.querySelectorAll('.nav-link').forEach(function (link) {
      link.addEventListener('click', function () {
        hamburger.classList.remove('active');
        nav.classList.remove('open');
      });
    });

    // Close on outside click
    document.addEventListener('click', function (e) {
      if (!header.contains(e.target) && nav.classList.contains('open')) {
        hamburger.classList.remove('active');
        nav.classList.remove('open');
      }
    });
  }

  /* ---------- LIGHTBOX ---------- */
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxClose = document.getElementById('lightbox-close');

  function openLightbox(src) {
    lightboxImg.src = src;
    lightbox.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    lightbox.classList.remove('active');
    document.body.style.overflow = '';
  }

  // Attach click handlers to gallery items
  document.querySelectorAll('[data-lightbox]').forEach(function (item) {
    item.addEventListener('click', function (e) {
      e.preventDefault();
      var href = this.getAttribute('href');
      if (href) openLightbox(href);
    });
  });

  if (lightboxClose) {
    lightboxClose.addEventListener('click', closeLightbox);
  }

  lightbox.addEventListener('click', function (e) {
    if (e.target === lightbox) closeLightbox();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeLightbox();
  });

  /* ---------- INTERSECTION OBSERVER (fade-in) ---------- */
  const observer = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target); // only once
        }
      });
    },
    { threshold: 0.15, rootMargin: '0px 0px -40px 0px' }
  );

  // Observe section headers and cards
  document.querySelectorAll(
    '.section-header, .service-card, .team-card, .gallery-item, .about-grid, .location-grid, .contact-centered'
  ).forEach(function (el) {
    el.classList.add('fade-in');
    observer.observe(el);
  });
});
