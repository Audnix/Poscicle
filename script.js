/**
 * POSICLE — Main JavaScript
 * Interacciones, animaciones y funcionalidades premium
 */

(function () {
  'use strict';

  /* --------------------------------------------------------------------------
     Utilidades
     -------------------------------------------------------------------------- */
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;

  /* --------------------------------------------------------------------------
     Loader
     -------------------------------------------------------------------------- */
  function initLoader() {
    const loader = $('#loader');
    if (!loader) return;

    const hide = () => {
      loader.classList.add('hidden');
      document.body.classList.add('loaded');
      setTimeout(() => loader.remove(), 700);
    };

    if (document.readyState === 'complete') {
      setTimeout(hide, 1200);
    } else {
      window.addEventListener('load', () => setTimeout(hide, 800));
    }
  }

  /* --------------------------------------------------------------------------
     Tema claro / oscuro
     -------------------------------------------------------------------------- */
  function initTheme() {
    const toggle = $('#themeToggle');
    const html = document.documentElement;
    const stored = localStorage.getItem('posicle-theme');

    if (stored) {
      html.setAttribute('data-theme', stored);
    } else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
      html.setAttribute('data-theme', 'dark');
    }

    toggle?.addEventListener('click', () => {
      const next = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      html.setAttribute('data-theme', next);
      localStorage.setItem('posicle-theme', next);
    });
  }

  /* --------------------------------------------------------------------------
     Barra de progreso de scroll
     -------------------------------------------------------------------------- */
  function initScrollProgress() {
    const bar = $('#scrollProgressBar');
    const container = $('.scroll-progress');
    if (!bar) return;

    const update = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const percent = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
      bar.style.width = `${percent}%`;
      container?.setAttribute('aria-valuenow', Math.round(percent));
    };

    window.addEventListener('scroll', update, { passive: true });
    update();
  }

  /* --------------------------------------------------------------------------
     Header sticky
     -------------------------------------------------------------------------- */
  function initHeader() {
    const header = $('#header');
    if (!header) return;

    const onScroll = () => {
      header.classList.toggle('scrolled', window.scrollY > 40);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* --------------------------------------------------------------------------
     Menú móvil
     -------------------------------------------------------------------------- */
  function initNav() {
    const toggle = $('#navToggle');
    const menu = $('#navMenu');
    if (!toggle || !menu) return;

    toggle.addEventListener('click', () => {
      const open = menu.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open);
    });

    $$('.nav__menu a', menu).forEach((link) => {
      link.addEventListener('click', () => {
        menu.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* --------------------------------------------------------------------------
     Volver arriba
     -------------------------------------------------------------------------- */
  function initBackToTop() {
    const btn = $('#backToTop');
    if (!btn) return;

    window.addEventListener('scroll', () => {
      btn.hidden = window.scrollY < 400;
    }, { passive: true });

    btn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    });
  }

  /* --------------------------------------------------------------------------
     AOS — animaciones al scroll (equivalente)
     -------------------------------------------------------------------------- */
  function initAOS() {
    const elements = $$('[data-aos]');
    if (!elements.length || prefersReducedMotion) {
      elements.forEach((el) => el.classList.add('aos-animate'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const delay = entry.target.dataset.aosDelay || 0;
            setTimeout(() => {
              entry.target.classList.add('aos-animate');
            }, Number(delay));
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );

    elements.forEach((el) => observer.observe(el));
  }

  /* --------------------------------------------------------------------------
     Contadores y gráficos de estadísticas
     -------------------------------------------------------------------------- */
  function initStats() {
    const statSection = $('#estadisticas');
    if (!statSection) return;

    let animated = false;

    const animateCounters = () => {
      $$('[data-count]', statSection).forEach((el) => {
        const target = Number(el.dataset.count);
        const duration = 1500;
        const start = performance.now();

        const step = (now) => {
          const progress = Math.min((now - start) / duration, 1);
          const eased = 1 - Math.pow(1 - progress, 3);
          el.textContent = Math.round(target * eased);
          if (progress < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
    };

    const animateRings = () => {
      const circumference = 2 * Math.PI * 52;
      $$('.stat-ring__fill', statSection).forEach((circle) => {
        const percent = Number(circle.dataset.percent) || 0;
        const offset = circumference - (percent / 100) * circumference;
        circle.style.strokeDashoffset = offset;
      });
    };

    const animateBars = () => {
      $$('.progress-bar__fill', statSection).forEach((bar) => {
        const width = bar.dataset.width || 0;
        bar.style.width = `${width}%`;
      });
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !animated) {
          animated = true;
          animateCounters();
          animateRings();
          animateBars();
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );

    observer.observe(statSection);

    // Inicializar stroke-dasharray en anillos
    $$('.stat-ring__fill').forEach((circle) => {
      const circumference = 2 * Math.PI * 52;
      circle.style.strokeDasharray = circumference;
      circle.style.strokeDashoffset = circumference;
    });
  }

  /* --------------------------------------------------------------------------
     Carrusel de testimonios
     -------------------------------------------------------------------------- */
  function initTestimonials() {
    const track = $('#testimonialTrack');
    const prev = $('#testPrev');
    const next = $('#testNext');
    const dotsContainer = $('#testDots');
    if (!track) return;

    const slides = $$('.testimonial-card', track);
    let index = 0;
    let autoplayTimer;

    slides.forEach((_, i) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.setAttribute('role', 'tab');
      dot.setAttribute('aria-label', `Testimonio ${i + 1}`);
      if (i === 0) dot.classList.add('active');
      dot.addEventListener('click', () => goTo(i));
      dotsContainer?.appendChild(dot);
    });

    const dots = dotsContainer ? $$('button', dotsContainer) : [];

    function goTo(i) {
      index = (i + slides.length) % slides.length;
      track.style.transform = `translateX(-${index * 100}%)`;
      slides.forEach((s, j) => {
        s.setAttribute('aria-hidden', j !== index);
      });
      dots.forEach((d, j) => d.classList.toggle('active', j === index));
    }

    function nextSlide() { goTo(index + 1); }
    function prevSlide() { goTo(index - 1); }

    prev?.addEventListener('click', prevSlide);
    next?.addEventListener('click', nextSlide);

    const startAutoplay = () => {
      if (prefersReducedMotion) return;
      autoplayTimer = setInterval(nextSlide, 5000);
    };
    const stopAutoplay = () => clearInterval(autoplayTimer);

    track.closest('.testimonial-carousel')?.addEventListener('mouseenter', stopAutoplay);
    track.closest('.testimonial-carousel')?.addEventListener('mouseleave', startAutoplay);

    startAutoplay();
  }

  /* --------------------------------------------------------------------------
     Galería Masonry + Modal
     -------------------------------------------------------------------------- */
  function initGallery() {
    const items = $$('.masonry__item');
    const modal = $('#galleryModal');
    const modalImg = $('#modalImg');
    const modalTitle = $('#modalTitle');
    const closeBtn = $('#modalClose');
    const backdrop = $('#modalBackdrop');
    const prevBtn = $('#modalPrev');
    const nextBtn = $('#modalNext');
    const imgWrap = $('#modalImgWrap');

    if (!items.length || !modal) return;

    const captions = [
      'Heladitos frescos POSICLE',
      'Sabor Cocoa — clásico intenso',
      'Producción artesanal',
      'Clientes felices en Managua',
      'Verano y frescura',
      'Variedad de sabores tradicionales',
    ];

    const gradients = [
      'linear-gradient(135deg, #ff6bb5, #994d47)',
      'linear-gradient(135deg, #5c3d2e, #8b5a3c)',
      'linear-gradient(135deg, #2d933c, #9d8361)',
      'linear-gradient(135deg, #00bfff, #002b5b)',
      'linear-gradient(135deg, #ffd93d, #994d47)',
      'linear-gradient(135deg, #ff9fd4, #7ddfff)',
    ];

    let currentIndex = 0;

    function openModal(index) {
      currentIndex = index;
      updateModal();
      modal.hidden = false;
      document.body.style.overflow = 'hidden';
      closeBtn?.focus();
    }

    function closeModal() {
      modal.hidden = true;
      document.body.style.overflow = '';
      modalImg?.classList.remove('zoomed');
    }

    function updateModal() {
      if (modalImg) modalImg.style.background = gradients[currentIndex];
      if (modalTitle) modalTitle.textContent = captions[currentIndex];
    }

    items.forEach((item) => {
      item.addEventListener('click', () => {
        openModal(Number(item.dataset.index));
      });
    });

    closeBtn?.addEventListener('click', closeModal);
    backdrop?.addEventListener('click', closeModal);

    prevBtn?.addEventListener('click', () => {
      currentIndex = (currentIndex - 1 + items.length) % items.length;
      updateModal();
    });

    nextBtn?.addEventListener('click', () => {
      currentIndex = (currentIndex + 1) % items.length;
      updateModal();
    });

    imgWrap?.addEventListener('click', () => {
      modalImg?.classList.toggle('zoomed');
    });

    document.addEventListener('keydown', (e) => {
      if (modal.hidden) return;
      if (e.key === 'Escape') closeModal();
      if (e.key === 'ArrowLeft') prevBtn?.click();
      if (e.key === 'ArrowRight') nextBtn?.click();
    });
  }

  /* --------------------------------------------------------------------------
     Formulario → WhatsApp
     -------------------------------------------------------------------------- */
  function initContactForm() {
    const form = $('.contact-form');
    if (!form) return;

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const nombre = $('#nombre', form)?.value.trim() || '';
      const mensaje = $('#mensaje', form)?.value.trim() || '';
      const text = encodeURIComponent(`Hola POSICLE, soy ${nombre}. ${mensaje}`);
      window.open(`https://wa.me/50589746581?text=${text}`, '_blank', 'noopener,noreferrer');
    });
  }

  /* --------------------------------------------------------------------------
     Parallax suave en hero
     -------------------------------------------------------------------------- */
  function initParallax() {
    if (prefersReducedMotion || isTouchDevice) return;

    const orbs = $$('.hero__orb');
    const hero = $('.hero');
    if (!hero || !orbs.length) return;

    window.addEventListener(
      'scroll',
      () => {
        const rect = hero.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > window.innerHeight) return;
        const offset = window.scrollY * 0.15;
        orbs.forEach((orb, i) => {
          const factor = (i + 1) * 0.08;
          orb.style.transform = `translateY(${offset * factor}px)`;
        });
      },
      { passive: true }
    );
  }

  /* --------------------------------------------------------------------------
     Cursor personalizado
     -------------------------------------------------------------------------- */
  function initCustomCursor() {
    if (isTouchDevice || prefersReducedMotion) return;

    const cursor = $('#customCursor');
    if (!cursor) return;

    const dot = $('.custom-cursor__dot', cursor);
    const ring = $('.custom-cursor__ring', cursor);

    let mouseX = 0;
    let mouseY = 0;
    let ringX = 0;
    let ringY = 0;

    document.addEventListener('mousemove', (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (dot) {
        dot.style.left = `${mouseX}px`;
        dot.style.top = `${mouseY}px`;
      }
    });

    const animateRing = () => {
      ringX += (mouseX - ringX) * 0.15;
      ringY += (mouseY - ringY) * 0.15;
      if (ring) {
        ring.style.left = `${ringX}px`;
        ring.style.top = `${ringY}px`;
      }
      requestAnimationFrame(animateRing);
    };
    animateRing();

    const interactive = 'a, button, .flavor-card, .masonry__item, .btn, input, textarea';
    document.addEventListener('mouseover', (e) => {
      if (e.target.closest(interactive)) {
        cursor.classList.add('hover');
      }
    });
    document.addEventListener('mouseout', (e) => {
      if (e.target.closest(interactive)) {
        cursor.classList.remove('hover');
      }
    });
  }

  /* --------------------------------------------------------------------------
     Partículas de hielo (canvas)
     -------------------------------------------------------------------------- */
  function initIceParticles() {
    if (prefersReducedMotion) return;

    const canvas = $('#iceParticles');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    let particles = [];
    let w, h;
    let animationId;

    const resize = () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    };

    class Particle {
      constructor() {
        this.reset();
      }
      reset() {
        this.x = Math.random() * w;
        this.y = Math.random() * h;
        this.size = Math.random() * 4 + 1;
        this.speedY = Math.random() * 0.5 + 0.2;
        this.speedX = (Math.random() - 0.5) * 0.3;
        this.opacity = Math.random() * 0.4 + 0.1;
        this.rotation = Math.random() * Math.PI * 2;
      }
      update() {
        this.y -= this.speedY;
        this.x += this.speedX;
        this.rotation += 0.01;
        if (this.y < -10) this.reset();
        if (this.x < 0 || this.x > w) this.speedX *= -1;
      }
      draw() {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation);
        ctx.globalAlpha = this.opacity;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(0, -this.size);
        ctx.lineTo(this.size * 0.3, 0);
        ctx.lineTo(0, this.size);
        ctx.lineTo(-this.size * 0.3, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    const init = () => {
      resize();
      const count = Math.min(50, Math.floor((w * h) / 25000));
      particles = Array.from({ length: count }, () => new Particle());
    };

    const loop = () => {
      ctx.clearRect(0, 0, w, h);
      particles.forEach((p) => {
        p.update();
        p.draw();
      });
      animationId = requestAnimationFrame(loop);
    };

    init();
    loop();

    window.addEventListener('resize', () => {
      cancelAnimationFrame(animationId);
      init();
      loop();
    });
  }

  /* --------------------------------------------------------------------------
     Efecto 3D en tarjetas de sabores (tilt)
     -------------------------------------------------------------------------- */
  function initFlavorTilt() {
    if (isTouchDevice || prefersReducedMotion) return;

    $$('.flavor-card').forEach((card) => {
      const inner = $('.flavor-card__inner', card);
      if (!inner) return;

      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        inner.style.transform = `rotateX(${-y * 12}deg) rotateY(${x * 12}deg) translateY(-10px)`;
      });

      card.addEventListener('mouseleave', () => {
        inner.style.transform = '';
      });
    });
  }

  /* --------------------------------------------------------------------------
     Año en footer
     -------------------------------------------------------------------------- */
  function initYear() {
    const yearEl = $('#year');
    if (yearEl) yearEl.textContent = new Date().getFullYear();
  }

  /* --------------------------------------------------------------------------
     Smooth scroll para anclas
     -------------------------------------------------------------------------- */
  function initSmoothAnchors() {
    $$('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener('click', (e) => {
        const id = anchor.getAttribute('href');
        if (!id || id === '#') return;
        const target = $(id);
        if (!target) return;
        e.preventDefault();
        target.scrollIntoView({
          behavior: prefersReducedMotion ? 'auto' : 'smooth',
          block: 'start',
        });
      });
    });
  }

  /* --------------------------------------------------------------------------
     Inicialización
     -------------------------------------------------------------------------- */
  function init() {
    initLoader();
    initTheme();
    initScrollProgress();
    initHeader();
    initNav();
    initBackToTop();
    initAOS();
    initStats();
    initTestimonials();
    initGallery();
    initContactForm();
    initParallax();
    initCustomCursor();
    initIceParticles();
    initFlavorTilt();
    initYear();
    initSmoothAnchors();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
