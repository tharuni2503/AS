// Cinematic but non-trapping motion. Progressive enhancement only:
// if GSAP/ScrollTrigger or JS is unavailable, every element stays visible.

const prefersReduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function revealObserver() {
  const targets = document.querySelectorAll('[data-reveal], [data-reveal-group]');
  if (!targets.length) return;
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  targets.forEach((el) => {
    el.querySelectorAll(':scope > *').forEach((child, index) => child.style.setProperty('--reveal-index', index));
    observer.observe(el);
  });
}

function heroEntrance() {
  const hero = document.querySelector('.hero');
  if (!hero) return;
  requestAnimationFrame(() => requestAnimationFrame(() => {
    hero.classList.add('animating');
    window.setTimeout(() => hero.classList.add('settled'), 1800);
  }));
}

function scrollProgress() {
  const bar = document.getElementById('scrollProgress');
  if (!bar) return;
  let queued = false;
  const update = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    bar.style.transform = `scaleX(${progress})`;
    queued = false;
  };
  const queue = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  };
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue, { passive: true });
  update();
}

function counters() {
  const nodes = document.querySelectorAll('[data-count]');
  if (!nodes.length) return;
  const run = (el) => {
    const target = Number(el.dataset.count) || 0;
    const suffix = el.dataset.countSuffix || '';
    if (prefersReduced()) {
      el.textContent = `${target}${suffix}`;
      return;
    }
    const start = performance.now();
    const duration = 1000;
    const step = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 4);
      el.textContent = `${Math.round(target * eased)}${suffix}`;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      run(entry.target);
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.5 });
  nodes.forEach((el) => observer.observe(el));
}

function journeySequence() {
  const journey = document.querySelector('[data-journey]');
  if (!journey) return;
  const steps = [...journey.querySelectorAll('.step')];
  let started = false;
  const run = () => {
    if (started) return;
    started = true;
    journey.classList.add('is-active');
    steps.forEach((step, index) => {
      window.setTimeout(() => step.classList.add('is-active'), 180 + index * 360);
    });
  };
  const observer = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting && entry.intersectionRatio >= 0.3)) {
      run();
      observer.disconnect();
    }
  }, { threshold: [0, 0.3, 0.6] });
  observer.observe(journey);
}

function gsapChoreography() {
  const gsap = window.gsap;
  if (!gsap || prefersReduced()) return;
  const ScrollTrigger = window.ScrollTrigger;
  if (ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

  // Layered hero depth: gentle, scrubbed parallax rather than pinned scrolling.
  // Disabled on small screens so the entrance stays crisp and touch scrolling calm.
  const hero = document.querySelector('.hero');
  const addHeroParallax = () => {
    if (!hero || !ScrollTrigger) return;
    const image = hero.querySelector('.hero__frame img');
    const inset = hero.querySelector('.hero__inset');
    const badge = hero.querySelector('.hero__badge');
    const trigger = { trigger: hero, start: 'top top', end: 'bottom top' };
    if (image) {
      gsap.to(image, { yPercent: 6, ease: 'none', scrollTrigger: { ...trigger, scrub: 1.2 } });
    }
    if (inset) {
      gsap.to(inset, { y: -34, ease: 'none', scrollTrigger: { ...trigger, scrub: 1.3 } });
    }
    if (badge) {
      gsap.to(badge, { y: 22, ease: 'none', scrollTrigger: { ...trigger, scrub: 1.5 } });
    }
  };
  if (gsap.matchMedia) {
    gsap.matchMedia().add('(min-width: 641px)', addHeroParallax);
  } else if (window.matchMedia('(min-width: 641px)').matches) {
    addHeroParallax();
  }

  // Editorial statement: clipped word-by-word reveal.
  const statement = document.querySelector('[data-statement]');
  if (statement && ScrollTrigger) {
    const words = statement.querySelectorAll('.word');
    if (words.length) {
      gsap.from(words, {
        y: 28,
        opacity: 0,
        duration: 0.9,
        stagger: 0.055,
        ease: 'power3.out',
        scrollTrigger: { trigger: statement, start: 'top 78%', once: true }
      });
    }
  }

  document.querySelectorAll('[data-parallax]').forEach((el) => {
    if (!ScrollTrigger) return;
    const speed = Number(el.dataset.parallax) || 0.1;
    gsap.fromTo(el, { y: -30 * speed }, {
      y: 70 * speed,
      ease: 'none',
      scrollTrigger: { trigger: el.closest('section') || el, start: 'top bottom', end: 'bottom top', scrub: 1 }
    });
  });
}

export function initMotion() {
  if (prefersReduced()) {
    document.documentElement.classList.remove('motion-ready');
    return;
  }
  document.documentElement.classList.add('motion-ready');
  scrollProgress();
  revealObserver();
  heroEntrance();
  counters();
  journeySequence();
  gsapChoreography();
}
