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

function homepageScenes() {
  if (document.body.dataset.page !== 'home') return;
  const scenes = [...document.querySelectorAll('main > [data-scene]')];
  if (!scenes.length) return;

  const clamp01 = (value) => Math.min(1, Math.max(0, value));
  const round = (value) => Number(value.toFixed(3));
  const mediaByScene = new Map();

  if (prefersReduced()) {
    scenes.forEach((scene) => {
      scene.style.setProperty('--scene-progress', '1');
      scene.style.setProperty('--scene-glow', '0');
      scene.classList.remove('is-current');
    });
    return;
  }

  scenes.forEach((scene) => {
    if (!scene.querySelector(':scope > .scene-aura')) {
      const aura = document.createElement('span');
      aura.className = 'scene-aura';
      aura.setAttribute('aria-hidden', 'true');
      const rule = document.createElement('span');
      rule.className = 'scene-rule';
      rule.setAttribute('aria-hidden', 'true');
      scene.prepend(aura, rule);
    }
    scene.querySelectorAll('[data-reveal]').forEach((el, index) => {
      el.style.setProperty('--scene-order', String(Math.min(index, 8)));
    });
    mediaByScene.set(scene, [...scene.querySelectorAll('[data-scene-media]')]);
  });

  const lean = (navigator.connection && navigator.connection.saveData)
    || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);

  const update = () => {
    const viewport = window.innerHeight || document.documentElement.clientHeight;
    const range = window.matchMedia('(max-width: 640px)').matches ? 6 : 12;
    scenes.forEach((scene) => {
      const rect = scene.getBoundingClientRect();
      const distance = Math.max(1, rect.height + viewport * 0.75);
      const progress = clamp01((viewport * 0.88 - rect.top) / distance);
      const glow = Math.sin(Math.PI * progress);
      const drift = lean ? 0 : round((0.5 - progress) * range);

      scene.style.setProperty('--scene-progress', round(progress));
      scene.style.setProperty('--scene-glow', round(glow));
      scene.classList.toggle('is-current', progress > 0.18 && progress < 0.82);
      mediaByScene.get(scene).forEach((el) => el.style.setProperty('--scene-drift', `${drift}px`));
    });
  };

  let queued = false;
  const queue = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      update();
      queued = false;
    });
  };

  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue, { passive: true });
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(queue);
    scenes.forEach((scene) => observer.observe(scene));
  }
  queue();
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
  const line = journey.querySelector('.journey__line');
  const fill = line?.querySelector('span');
  const stepsGrid = journey.querySelector('.journey__steps');
  if (!steps.length || !line || !fill || !stepsGrid) return;

  const round = (value) => Number(value.toFixed(3));
  steps.forEach((step, index) => step.style.setProperty('--step-delay', `${index * 120}ms`));

  // Hide the steps before motion-ready applies its transitions, so the page
  // never flashes visible steps that then fade out before the reveal.
  if (!prefersReduced()) {
    steps.forEach((step) => {
      step.style.transition = 'none';
      step.style.opacity = '0';
      step.style.transform = 'translateY(22px)';
    });
    void journey.offsetWidth;
    requestAnimationFrame(() => {
      steps.forEach((step) => {
        step.style.transition = '';
        step.style.opacity = '';
        step.style.transform = '';
      });
    });
  }

  const centerInJourney = (element) => {
    let x = 0;
    let y = 0;
    let node = element;
    while (node && node !== journey) {
      x += node.offsetLeft;
      y += node.offsetTop;
      node = node.offsetParent;
    }
    return {
      x: x + element.offsetWidth / 2,
      y: y + element.offsetHeight / 2
    };
  };

  let firstCenter = { x: 0, y: 0 };
  let lastCenter = { x: 0, y: 0 };

  const layout = () => {
    firstCenter = centerInJourney(steps[0].querySelector('.step__num'));
    lastCenter = centerInJourney(steps[steps.length - 1].querySelector('.step__num'));
    const vertical = getComputedStyle(stepsGrid).gridTemplateColumns.split(' ').length === 1;

    line.style.left = `${round(firstCenter.x)}px`;
    line.style.top = `${round(firstCenter.y)}px`;
    line.style.right = 'auto';
    line.style.bottom = 'auto';
    line.classList.toggle('is-vertical', vertical);
    if (vertical) {
      line.style.width = '1px';
      line.style.height = `${Math.max(0, round(lastCenter.y - firstCenter.y))}px`;
    } else {
      line.style.width = `${Math.max(0, round(lastCenter.x - firstCenter.x))}px`;
      line.style.height = '1px';
    }
  };

  const reveal = () => {
    journey.classList.add('is-active');
    steps.forEach((step) => step.classList.add('is-active'));
  };

  layout();

  if (prefersReduced()) {
    fill.style.width = '100%';
    fill.style.height = '100%';
    reveal();
    return;
  }

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      reveal();
      observer.disconnect();
    }, { threshold: 0.18, rootMargin: '0px 0px -12% 0px' });
    observer.observe(journey);
  } else {
    const onScroll = () => {
      const viewport = window.innerHeight || document.documentElement.clientHeight;
      if (journey.getBoundingClientRect().top > viewport * 0.82) return;
      reveal();
      window.removeEventListener('scroll', onScroll);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  window.addEventListener('resize', layout, { passive: true });
  if ('ResizeObserver' in window) new ResizeObserver(layout).observe(journey);
}

function offeringsSequence() {
  const grid = document.querySelector('.loan-grid[data-offerings]');
  if (!grid) return;
  const section = grid.closest('.loan-section') || grid;
  const cards = [...grid.querySelectorAll('.loan-card')];
  const fill = section.querySelector('.offerings-progress span');
  if (!cards.length) return;

  const clamp01 = (value) => Math.min(1, Math.max(0, value));
  const round = (value) => Number(value.toFixed(3));
  const mobileRail = () => getComputedStyle(grid).overflowX === 'auto' && grid.scrollWidth > grid.clientWidth + 1;

  const setCard = (card, progress) => {
    const p = clamp01(progress);
    card.style.setProperty('--offerings-opacity', String(round(p)));
    card.style.setProperty('--offerings-y', `${round((1 - p) * 18)}px`);
  };

  const setFill = (progress) => {
    if (fill) fill.style.transform = `scaleX(${round(clamp01(progress))})`;
  };

  const update = () => {
    const viewport = window.innerHeight || document.documentElement.clientHeight;
    const sectionRect = section.getBoundingClientRect();

    if (mobileRail()) {
      const gate = clamp01((viewport * 0.9 - sectionRect.top) / (viewport * 0.55));
      const gridRect = grid.getBoundingClientRect();
      cards.forEach((card) => {
        const cardRect = card.getBoundingClientRect();
        const revealSpan = Math.max(1, cardRect.width * 0.85);
        const inRail = clamp01((gridRect.right - cardRect.left) / revealSpan);
        setCard(card, Math.min(inRail, gate));
      });
      const scrollable = Math.max(1, grid.scrollWidth - grid.clientWidth);
      setFill(grid.scrollLeft / scrollable);
      return;
    }

    const distance = Math.max(1, sectionRect.height + viewport * 0.5);
    const pageProgress = clamp01((viewport * 0.8 - sectionRect.top) / distance);
    const windowSize = 0.32;
    cards.forEach((card, index) => {
      const center = cards.length > 1 ? index / (cards.length - 1) : 1;
      const start = center * (1 - windowSize);
      setCard(card, (pageProgress - start) / windowSize);
    });
    setFill(pageProgress);
  };

  if (prefersReduced()) {
    grid.classList.remove('is-scrubbing');
    cards.forEach((card) => {
      card.style.removeProperty('--offerings-opacity');
      card.style.removeProperty('--offerings-y');
    });
    setFill(1);
    return;
  }

  grid.classList.add('is-scrubbing');
  let queued = false;
  const queue = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      update();
      queued = false;
    });
  };

  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue, { passive: true });
  grid.addEventListener('scroll', queue, { passive: true });
  if ('ResizeObserver' in window) new ResizeObserver(queue).observe(section);
  queue();
}

// Editorial statement: a short stagger driven by IntersectionObserver, with no
// timeline library and no invisible content when JavaScript is unavailable.
function statementReveal() {
  const statement = document.querySelector('[data-statement]');
  if (!statement) return;
  const words = [...statement.querySelectorAll('.word')];
  const perLayer = Math.max(1, words.length / 2);
  words.forEach((word, index) => word.style.setProperty('--word-index', index % perLayer));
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
    if (image) image.style.transform = `translate3d(0, ${(progress * 8).toFixed(2)}px, 0) scale(1.04)`;
    if (badge) badge.style.transform = `translate3d(0, ${(progress * 12).toFixed(2)}px, 0)`;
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

function explodedAssembly() {
  const stage = document.querySelector('[data-exploded]');
  if (!stage || prefersReduced()) return;
  const canvas = stage.querySelector('[data-exploded-canvas]');
  const status = stage.querySelector('[data-exploded-status]');
  const nodes = [...stage.querySelectorAll('.exploded-node')];
  const links = [...stage.querySelectorAll('.exploded-link')];
  if (!canvas || !nodes.length) return;

  const round = (value) => Number(value.toFixed(3));
  const statuses = [
    'Scroll to connect the dots',
    'Products and profiles align',
    'Lenders join the picture',
    'Your next step is clear'
  ];
  const thresholds = [0.22, 0.5, 0.78];
  let currentPhase = -1;

  stage.classList.add('is-ready');

  const measure = () => {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    nodes.forEach((node, index) => {
      const link = links[index];
      if (!link) return;
      const ox = parseFloat(node.style.getPropertyValue('--ox')) / 100;
      const oy = parseFloat(node.style.getPropertyValue('--oy')) / 100;
      const dx = rect.width * ox;
      const dy = rect.height * oy;
      link.style.setProperty('--len', `${round(Math.hypot(dx, dy))}px`);
      link.style.setProperty('--angle', `${round(Math.atan2(dy, dx))}rad`);
    });
  };

  const update = () => {
    const rect = stage.getBoundingClientRect();
    const viewport = window.innerHeight || document.documentElement.clientHeight;
    const span = Math.max(1, rect.height - viewport);
    const progress = clamp(-rect.top / span, 0, 1);

    stage.style.setProperty('--explode-progress', round(progress));
    stage.style.setProperty('--hub-scale', round(0.68 + progress * 0.5));
    nodes.forEach((node, index) => {
      const p = clamp((progress - (0.06 + index * 0.09)) / 0.42, 0, 1);
      node.style.setProperty('--p', round(p));
      if (links[index]) links[index].style.setProperty('--p', round(p));
    });

    const phase = thresholds.filter((threshold) => progress >= threshold).length;
    if (phase !== currentPhase) {
      currentPhase = phase;
      if (status) status.textContent = statuses[phase];
    }
  };

  let queued = false;
  const queue = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      update();
      queued = false;
    });
  };

  measure();
  update();
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', () => {
    measure();
    queue();
  }, { passive: true });
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(() => {
      measure();
      queue();
    });
    observer.observe(canvas);
  }
}

// Poster lockup: y, scale and alpha stay independent so the hero title lifts,
// tightens and fades on separate curves without a new hero section.
function posterLockup() {
  const hero = document.querySelector('.hero[data-scene]');
  const title = hero?.querySelector('.hero-title');
  if (!hero || !title || prefersReduced()) return;

  const round = (value) => Number(value.toFixed(3));
  let queued = false;

  const update = () => {
    queued = false;
    const rect = hero.getBoundingClientRect();
    const distance = Math.max(1, rect.height * 0.8);
    const progress = clamp(-rect.top / distance, 0, 1);
    hero.style.setProperty('--hero-y', `${round(-progress * 36)}px`);
    hero.style.setProperty('--hero-scale', round(1 - progress * 0.06));
    hero.style.setProperty('--hero-alpha', round(1 - progress * 0.32));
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

// Closing band: an ambient light sweep travels across the panel on its own
// scroll curve. It is decorative only and never carries content.
function ctaSheen() {
  const band = document.querySelector('.cta-band');
  if (!band || prefersReduced()) return;

  const round = (value) => Number(value.toFixed(3));
  let queued = false;

  const update = () => {
    queued = false;
    const rect = band.getBoundingClientRect();
    const viewport = window.innerHeight || document.documentElement.clientHeight;
    if (rect.bottom <= 0 || rect.top >= viewport) return;
    const progress = clamp((viewport - rect.top) / Math.max(1, viewport + rect.height), 0, 1);
    band.style.setProperty('--cta-shift', `${round((progress - 0.5) * 140)}%`);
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
  homepageScenes();
  counters();
  journeySequence();
  offeringsSequence();
  explodedAssembly();
  posterLockup();
  ctaSheen();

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
