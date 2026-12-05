/**
 * Punto de entrada principal del Frontend (ES Modules).
 */

import { fetchSiteBundle } from './api.js';
import { initNavbar } from './navbar.js';
import { observeReveals } from './animations.js';
import { renderCompanyInfo, renderPortfolioSection, renderAboutAndMaterials } from './render.js';
import { initPortfolioInteractions } from './portfolio.js';
import { initQuoteCalculator } from './quote-calculator.js';
import { initChatbotHook } from './chatbot-hook.js';

async function bootstrap() {
  initNavbar();
  observeReveals();

  try {
    const siteData = await fetchSiteBundle();

    renderCompanyInfo(siteData.company);
    renderPortfolioSection(siteData.portfolio);
    renderAboutAndMaterials(siteData.catalog);
    initChatbotHook(siteData.company?.chatbot);

    const quoteCtrl = initQuoteCalculator({
      company: siteData.company,
      catalog: siteData.catalog,
    });

    initPortfolioInteractions({
      onSelectMaterialForQuote: (key) => quoteCtrl.selectMaterial(key),
    });

    observeReveals();
  } catch (err) {
    console.error('Error inicializando datos dinámicos:', err);
  }
}

bootstrap();
