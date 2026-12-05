/**
 * Interacciones del Portafolio: Filtros por categoría y Visor Lightbox completo.
 */

export function initPortfolioInteractions({ onSelectMaterialForQuote }) {
  const filterBar = document.getElementById('filter-bar');
  const portfolioGrid = document.getElementById('portfolio-grid');
  const lightbox = document.getElementById('lightbox');

  const lbImg = document.getElementById('lightbox-img');
  const lbCategory = document.getElementById('lightbox-category');
  const lbTitle = document.getElementById('lightbox-title');
  const lbDesc = document.getElementById('lightbox-desc');
  const lbMaterial = document.getElementById('lightbox-material');
  const lbSize = document.getElementById('lightbox-size');
  const lbFinish = document.getElementById('lightbox-finish');
  const lbPrev = document.getElementById('lightbox-prev');
  const lbNext = document.getElementById('lightbox-next');
  const lbQuoteBtn = document.getElementById('lightbox-quote-btn');

  const getAllCards = () => Array.from(portfolioGrid?.querySelectorAll('.work-card') || []);
  const getVisibleCards = () => getAllCards().filter((c) => !c.classList.contains('is-hidden'));

  // 1. Filtrado por categoría (delegación de eventos)
  filterBar?.addEventListener('click', (e) => {
    const btn = e.target.closest('.filter-btn');
    if (!btn) return;
    const category = btn.dataset.filter;

    filterBar.querySelectorAll('.filter-btn').forEach((b) => {
      const active = b === btn;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-selected', String(active));
    });

    getAllCards().forEach((card) => {
      const matches = category === 'all' || card.dataset.category === category;
      card.classList.toggle('is-hidden', !matches);
    });
  });

  // 2. Visor Lightbox
  let visibleCards = [];
  let currentIndex = 0;

  const renderLightboxCard = (card) => {
    if (!card) return;
    const img = card.querySelector('img');
    const badge = card.querySelector('.work-badge');
    const title = card.querySelector('.work-title');
    const desc = card.querySelector('.work-desc');

    lbImg.src = card.dataset.fullImg || (img ? img.currentSrc || img.src : '');
    lbImg.alt = img ? img.alt : '';
    lbCategory.textContent = badge ? badge.textContent : '';
    lbTitle.textContent = title ? title.textContent : '';
    lbDesc.textContent = desc ? desc.textContent : '';
    lbMaterial.textContent = card.dataset.material || 'Impresión gran formato';
    lbSize.textContent = card.dataset.size || 'A medida';
    lbFinish.textContent = card.dataset.finish || 'Acabado profesional';
    if (lbQuoteBtn) lbQuoteBtn.dataset.quoteKey = card.dataset.quoteKey || 'toldo';
  };

  const openLightbox = (card) => {
    if (!lightbox) return;
    visibleCards = getVisibleCards();
    currentIndex = Math.max(0, visibleCards.indexOf(card));
    renderLightboxCard(visibleCards[currentIndex]);
    lightbox.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  };

  const closeLightbox = () => {
    if (!lightbox) return;
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  };

  const stepLightbox = (delta) => {
    if (!visibleCards.length) return;
    currentIndex = (currentIndex + delta + visibleCards.length) % visibleCards.length;
    renderLightboxCard(visibleCards[currentIndex]);
  };

  portfolioGrid?.addEventListener('click', (e) => {
    const trigger = e.target.closest('.work-card-trigger');
    if (!trigger) return;
    const card = trigger.closest('.work-card');
    if (card) openLightbox(card);
  });

  if (lightbox) {
    lightbox.querySelectorAll('[data-close-lightbox]').forEach((el) => {
      el.addEventListener('click', closeLightbox);
    });
    lbPrev?.addEventListener('click', () => stepLightbox(-1));
    lbNext?.addEventListener('click', () => stepLightbox(1));

    document.addEventListener('keydown', (e) => {
      if (!lightbox.classList.contains('is-open')) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') stepLightbox(-1);
      if (e.key === 'ArrowRight') stepLightbox(1);
    });
  }

  lbQuoteBtn?.addEventListener('click', () => {
    const key = lbQuoteBtn.dataset.quoteKey || 'toldo';
    if (typeof onSelectMaterialForQuote === 'function') {
      onSelectMaterialForQuote(key);
    }
    closeLightbox();
    document.getElementById('cotizador')?.scrollIntoView({ behavior: 'smooth' });
  });
}
