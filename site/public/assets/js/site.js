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
  { name: 'ui', url: './ui.js', entry: 'initUI' },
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
    await adapter.load(CONTENT, { document, timeout: 3500 });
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

  await applyPublishedContent();

  const loaded = await Promise.allSettled(MODULES.map((mod) => import(mod.url)));
  loaded.forEach((result, index) => {
    const mod = MODULES[index];
    if (result.status === 'rejected') {
      console.error('[site] failed to load ' + mod.name + '.js:', result.reason);
      document.documentElement.setAttribute('data-boot-error', mod.name);
      return;
    }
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
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => { boot().catch((error) => console.error('[site] boot failed:', error)); }, { once: true });
} else {
  boot().catch((error) => console.error('[site] boot failed:', error));
}
