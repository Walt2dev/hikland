(() => {
  const header = document.getElementById('site-header');
  const toggle = document.getElementById('nav-toggle');
  const nav = document.getElementById('primary-nav');
  const year = document.getElementById('year');

  if (year) year.textContent = String(new Date().getFullYear());

  if (header) {
    let ticking = false;
    const updateHeader = () => {
      header.classList.toggle('is-scrolled', window.scrollY > 12);
      ticking = false;
    };
    updateHeader();
    window.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(updateHeader);
    }, { passive: true });
  }

  if (header && toggle && nav) {
    const closeNav = () => {
      header.classList.remove('nav-open');
      toggle.setAttribute('aria-expanded', 'false');
    };
    const openNav = () => {
      header.classList.add('nav-open');
      toggle.setAttribute('aria-expanded', 'true');
    };
    toggle.addEventListener('click', () => {
      if (header.classList.contains('nav-open')) closeNav();
      else openNav();
    });
    nav.querySelectorAll('a').forEach(link => link.addEventListener('click', closeNav));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeNav(); });
    document.addEventListener('click', e => {
      if (!header.classList.contains('nav-open')) return;
      if (header.contains(e.target)) return;
      closeNav();
    });
    window.addEventListener('resize', () => { if (window.innerWidth > 820) closeNav(); });
  }

  // Consola interactiva del Pulso del Tiempo (06:55 -> 07:00)
  const CLOCK_STEPS = [
    {
      time: '06:55',
      phase: 'SOL DETENIDO',
      pct: 16,
      title: 'El Prólogo del Amanecer Detenido',
      desc: 'Todos los relojes de pared en Hikland se clavaron a las 06:55. Miztli te espera mirando al horizonte mientras el sol permanece inmóvil.'
    },
    {
      time: '06:56',
      phase: 'OFICIO VIVO',
      pct: 33,
      title: 'Despertar de Minero, Herrero y Mecánico',
      desc: 'Extraes minerales por cordillera, forjas aleaciones en serie y ensamblas tu primer 4×4, camión o avioneta en el Taller Hikland.'
    },
    {
      time: '06:57',
      phase: 'TERRITORIOS',
      pct: 50,
      title: 'Pulso de los Cuatro Territorios',
      desc: 'Sofía Almaraz, Mateo Ibarra, Elena Quiroz y Don Tomás recuerdan tu reputación, te confían reliquias y abren rutas de fletes.'
    },
    {
      time: '06:58',
      phase: 'COMUNIDAD',
      pct: 68,
      title: 'Obras Cooperativas y Barrios Prósperos',
      desc: 'Tus negocios producen al día siguiente y los 4 monumentos comunitarios transforman el horizonte junto al Mercado P2P.'
    },
    {
      time: '06:59',
      phase: 'MEMORIA',
      pct: 84,
      title: 'Las 12 Casas-Memoria y el Cielo de Mil Años',
      desc: 'Cada objeto-ancla y cada una de las 7 constelaciones despierta el archivo olvidado del Guardián de la Memoria Total.'
    },
    {
      time: '07:00',
      phase: 'AMANECER',
      pct: 100,
      title: 'Nuevo Amanecer en Hikland',
      desc: 'El reloj de pared vuelve a marcar las 07:00, los barrios celebran tu huella y se desbloquea el circuito especial de Villa Hikland.'
    }
  ];

  const stepsBox = document.getElementById('clock-steps');
  if (stepsBox) {
    const valEl = document.getElementById('hero-clock-val');
    const phaseEl = document.getElementById('hero-clock-phase');
    const titleEl = document.getElementById('hero-clock-title');
    const descEl = document.getElementById('hero-clock-desc');
    const barEl = document.getElementById('hero-clock-bar');
    const btns = Array.from(stepsBox.querySelectorAll('.cstep'));
    let activeIdx = 0;

    const showStep = (idx) => {
      activeIdx = idx;
      const s = CLOCK_STEPS[idx] || CLOCK_STEPS[0];
      if (valEl) valEl.textContent = s.time;
      if (phaseEl) phaseEl.textContent = s.phase;
      if (titleEl) titleEl.textContent = s.title;
      if (descEl) descEl.textContent = s.desc;
      if (barEl) barEl.style.width = s.pct + '%';
      btns.forEach((b, i) => b.classList.toggle('active', i === idx));
    };

    btns.forEach((b, i) => b.addEventListener('click', () => showStep(i)));
    showStep(0);
  }

  // Scroll reveals
  const revealItems = document.querySelectorAll('.reveal');
  if (!revealItems.length) return;
  if (!('IntersectionObserver' in window)) {
    revealItems.forEach(item => item.classList.add('is-visible'));
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -30px 0px' });

  revealItems.forEach(item => observer.observe(item));
})();
