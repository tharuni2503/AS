// Cinematic but non-trapping motion, built on native browser primitives.
// Progressive enhancement only: without JS, IntersectionObserver, or with
// reduced motion requested, every element remains visible and usable.

const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const prefersReduced = () => reduceQuery.matches;
const supportsObserver = () => 'IntersectionObserver' in window;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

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
    const progress = max > 0 ? clamp(window.scrollY / max, 0, 1) : 0;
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
      const p = clamp((now - start) / duration, 0, 1);
      const eased = 1 - Math.pow(1 - p, 4);
      el.textContent = `${Math.round(target * eased)}${suffix}`;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  if (prefersReduced() || !supportsObserver()) {
    nodes.forEach(run);
    return;
  }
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
  const activateLine = () => journey.classList.add('is-active');

  if (prefersReduced() || !supportsObserver()) {
    activateLine();
    steps.forEach((step) => step.classList.add('is-active'));
    return;
  }

  const lineObserver = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) {
      activateLine();
      lineObserver.disconnect();
    }
  }, { threshold: 0.15 });
  lineObserver.observe(journey);

  const stepObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-active');
      stepObserver.unobserve(entry.target);
    }
  }, { threshold: 0.25, rootMargin: '0px 0px -10% 0px' });
  steps.forEach((step, index) => {
    step.style.setProperty('--step-delay', `${index * 110}ms`);
    stepObserver.observe(step);
  });
}

// Editorial statement: a short stagger driven by IntersectionObserver, with no
// timeline library and no invisible content when JavaScript is unavailable.
function statementReveal() {
  const statement = document.querySelector('[data-statement]');
  if (!statement) return;
  const words = [...statement.querySelectorAll('.word')];
  words.forEach((word, index) => word.style.setProperty('--word-index', index));
  const show = () => statement.classList.add('is-visible');
  if (!words.length || !supportsObserver()) {
    show();
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) {
      show();
      observer.disconnect();
    }
  }, { threshold: 0.18, rootMargin: '0px 0px -8% 0px' });
  observer.observe(statement);
}

// Gentle desktop-only depth. Transform-only updates are rAF-throttled and
// skipped for reduced motion, small screens, save-data and low-core devices.
function heroParallax() {
  if (prefersReduced() || !window.matchMedia('(min-width: 641px)').matches) return;
  if (navigator.connection && navigator.connection.saveData) return;
  if (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) return;
  const hero = document.querySelector('.hero');
  if (!hero) return;
  const image = hero.querySelector('.hero__frame img');
  const badge = hero.querySelector('.hero__badge');
  if (!image && !badge) return;
  let queued = false;
  const update = () => {
    queued = false;
    const rect = hero.getBoundingClientRect();
    if (rect.bottom <= 0 || rect.top >= window.innerHeight) return;
    const progress = clamp(-rect.top / Math.max(rect.height, 1), 0, 1);
    if (image) image.style.transform = `translate3d(0, ${(progress * 10).toFixed(2)}px, 0) scale(1.06)`;
    if (badge) badge.style.transform = `translate3d(0, ${(progress * 16).toFixed(2)}px, 0)`;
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

export function initMotion() {
  // These remain useful reading cues even when motion is reduced.
  scrollProgress();
  counters();
  journeySequence();

  if (prefersReduced()) {
    document.documentElement.classList.remove('motion-ready');
    return;
  }
  if (!supportsObserver()) return;

  document.documentElement.classList.add('motion-ready');
  revealObserver();
  heroEntrance();
  statementReveal();
  heroParallax();
}
