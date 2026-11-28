// Entry point. Order matters: chrome → content routers → interactions → motion.
import { renderChrome } from './components.js';
import { renderContent } from './render.js';
import { initDynamicPages } from './pages.js';
import { initUI } from './ui.js';
import { initAssistant } from './assistant.js';
import { initCalculators } from './calculators.js';
import { initMotion } from './motion.js';

function boot() {
  renderChrome();
  initDynamicPages();
  renderContent();
  initUI();
  initAssistant();
  initCalculators();
  initMotion();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}
