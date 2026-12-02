// Entry point. Published content is applied before any page module derives its
// data (menus, ticker, directory, assistant), so a published edit appears on
// the first render instead of only after a reload or navigation.
import * as CONTENT from './content.js';
// Calculators use only bundled maths and must stay usable while the optional
// published-content request is in flight. Loading them statically avoids a
// visible delay on calculator pages.
import { initCalculators } from './calculators.js';

const MODULES = [
  { name: 'components', url: './components.js', entry: 'renderChrome' },
  { name: 'pages', url: './pages.js', entry: 'initDynamicPages' },
  { name: 'render', url: './render.js', entry: 'renderContent' },
  { name: 'ui', url: './ui.js', entry: 'initUI', refresh: 'refreshContent' },
  { name: 'assistant', url: './assistant.js', entry: 'initAssistant' },
  { name: 'motion', url: './motion.js', entry: 'initMotion' }
];

async function applyPublishedContent() {
  try {
    await import('./published-content.js');
  } catch (error) {
    console.warn('[site] published-content unavailable; using bundled content.', error);
  }
  const adapter = globalThis.ASPublishedContent;
  if (!adapter || typeof adapter.load !== 'function') {
    document.documentElement.setAttribute('data-content-source', 'static');
    return;
  }
  try {
    // The page renders bundled content immediately, so this wait never blocks
    // first paint. Keep enough headroom for a cold serverless response: a 3.5s
    // cap intermittently fell back to the 37-record bundle while the live API
    // was returning 39 records in ~3.6s.
    const contentTimeout = (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function')
      ? new Promise((resolve) => { AbortSignal.timeout(9000).addEventListener('abort', resolve, { once: true }); })
      : new Promise((resolve) => { setTimeout(resolve, 9000); });
    await Promise.race([
      adapter.load(CONTENT, { document, timeout: 8000 }),
      contentTimeout.then(() => {
        console.warn('[site] published content timed out; using bundled content.');
        if (document.documentElement.getAttribute('data-content-source') !== 'server') {
          document.documentElement.setAttribute('data-content-source', 'static');
        }
      })
    ]);
  } catch (error) {
    console.warn('[site] published content failed; using bundled content.', error);
    document.documentElement.setAttribute('data-content-source', 'static');
  }
}

async function boot() {
  document.documentElement.setAttribute('data-app-ready', 'false');
  try {
    initCalculators();
  } catch (error) {
    console.error('[site] failed to initialise calculators:', error);
    document.documentElement.setAttribute('data-boot-error', 'calculators');
  }

  const contentDone = applyPublishedContent().catch((error) => {
    console.warn('[site] published content failed; using bundled content.', error);
    document.documentElement.setAttribute('data-content-source', 'static');
  });
  // Never block boot on published content. Modules initialise with bundled
  // content immediately; if server content arrives, content-derived modules
  // refresh below. This avoids a blank/broken page when /api/content hangs.
  if (!document.documentElement.getAttribute('data-content-source')) {
    document.documentElement.setAttribute('data-content-source', 'static');
  }

  const loaded = await Promise.allSettled(MODULES.map((mod) => import(mod.url)));
  const moduleResults = {};
  loaded.forEach((result, index) => {
    const mod = MODULES[index];
    if (result.status === 'rejected') {
      console.error('[site] failed to load ' + mod.name + '.js:', result.reason);
      document.documentElement.setAttribute('data-boot-error', mod.name);
      return;
    }
    moduleResults[mod.name] = result.value;
    try {
      if (typeof result.value[mod.entry] !== 'function') {
        throw new Error('missing ' + mod.entry + ' export');
      }
      result.value[mod.entry]();
    } catch (error) {
      console.error('[site] failed to initialise ' + mod.name + ':', error);
      document.documentElement.setAttribute('data-boot-error', mod.name);
    }
  });
  document.documentElement.setAttribute('data-app-ready', 'true');

  // If published content arrived after module init, refresh content-derived renders.
  contentDone.then(() => {
    if (document.documentElement.getAttribute('data-content-source') !== 'server') return;
    ['components', 'pages', 'render', 'ui', 'assistant'].forEach((name) => {
      const mod = moduleResults[name];
      const definition = MODULES.find((m) => m.name === name);
      const entry = definition && (definition.refresh || definition.entry);
      if (mod && entry && typeof mod[entry] === 'function') {
        try { mod[entry](); } catch (error) { console.warn('[site] late refresh failed for ' + name + ':', error); }
      }
    });
  }).catch(() => {});
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => { boot().catch((error) => console.error('[site] boot failed:', error)); }, { once: true });
} else {
  boot().catch((error) => console.error('[site] boot failed:', error));
}
