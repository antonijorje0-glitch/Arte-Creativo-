/**
 * Renderizador dinámico de Empresa, Clientes, Portafolio WebP, Materiales, Ubicación y Redes.
 */

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const SERVICE_ICONS = {
  billboard: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="14" rx="2"/><path d="M8 21h8"/><path d="M12 18v3"/></svg>',
  vinyl: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="M9 21V9"/></svg>',
  layers: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2 2 7l10 5 10-5-10-5Z"/><path d="m2 17 10 5 10-5"/><path d="m2 12 10 5 10-5"/></svg>',
  awning: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l2-5h14l2 5"/><path d="M3 9v11h18V9"/><path d="M9 20v-6h6v6"/></svg>',
  stand: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h16"/><path d="M6 20V8l6-4 6 4v12"/><path d="M10 20v-5h4v5"/></svg>',
};

const SOCIAL_ICONS = {
  whatsapp: '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.49 0 .14 5.34.14 11.91c0 2.1.55 4.15 1.59 5.95L0 24l6.3-1.65a11.9 11.9 0 0 0 5.75 1.47h.01c6.57 0 11.92-5.35 11.92-11.92 0-3.18-1.24-6.18-3.46-8.42ZM12.06 21.8h-.01a9.9 9.9 0 0 1-5.04-1.38l-.36-.21-3.74.98 1-3.64-.24-.37a9.86 9.86 0 0 1-1.52-5.27c0-5.46 4.45-9.9 9.92-9.9 2.65 0 5.14 1.03 7.01 2.91a9.85 9.85 0 0 1 2.9 7c0 5.46-4.45 9.88-9.92 9.88Zm5.44-7.42c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.21 5.09 4.5.71.31 1.27.49 1.7.63.72.23 1.37.2 1.88.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35Z"/></svg>',
  instagram: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>',
  facebook: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>',
};

function extractCoordsFromMapsUrl(url = '') {
  const placeMatch = String(url).match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
  if (placeMatch) return `${placeMatch[1]},${placeMatch[2]}`;
  const atMatch = String(url).match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (atMatch) return `${atMatch[1]},${atMatch[2]}`;
  return null;
}

export function renderCompanyInfo(company) {
  if (!company) return;

  const waUrl = `https://wa.me/${encodeURIComponent(company.whatsapp.number)}?text=${encodeURIComponent(company.whatsapp.defaultMessage)}`;

  document.querySelectorAll('[data-wa-direct]').forEach((el) => {
    el.setAttribute('href', waUrl);
  });

  document.querySelectorAll('[data-wa-short]').forEach((el) => {
    el.textContent = company.whatsapp.shortDisplay;
  });

  document.querySelectorAll('[data-wa-full]').forEach((el) => {
    el.textContent = company.whatsapp.display;
  });

  // Carrusel infinito de Clientes / Marcas e Instituciones con logos WebP
  const marqueeTrack = document.getElementById('clients-marquee-track');
  if (marqueeTrack && Array.isArray(company.clients) && company.clients.length > 0) {
    const buildClientCard = (c, isClone = false) => {
      const theme = ['light', 'red', 'dark'].includes(c.theme) ? c.theme : 'light';
      const webp = c.logo || '';
      const fallback = c.logoFallback || webp;
      const altText = isClone ? '' : `Logo de ${c.name}`;
      const logoMarkup = webp
        ? `<picture>
             <source srcset="${escapeHtml(webp)}" type="image/webp" />
             <img src="${escapeHtml(fallback)}" alt="${escapeHtml(altText)}" loading="lazy" decoding="async" />
           </picture>`
        : `<span class="client-logo-fallback">${escapeHtml(c.name)}</span>`;

      return `
        <article class="client-logo-card" ${isClone ? 'aria-hidden="true"' : ''}>
          <div class="client-logo-stage theme-${escapeHtml(theme)}">
            ${logoMarkup}
          </div>
          <div class="client-card-meta">
            <strong class="client-name">${escapeHtml(c.name)}</strong>
            <span class="client-sector mono-text">${escapeHtml(c.sector || '')}</span>
          </div>
        </article>
      `;
    };

    const groupPrimary = `<div class="clients-marquee-group">${company.clients.map((c) => buildClientCard(c, false)).join('')}</div>`;
    const groupClone = `<div class="clients-marquee-group" aria-hidden="true">${company.clients.map((c) => buildClientCard(c, true)).join('')}</div>`;
    marqueeTrack.innerHTML = groupPrimary + groupClone;
  }

  // Ubicación y Cobertura
  if (company.location) {
    const loc = company.location;
    const addrEl = document.getElementById('loc-address');
    if (addrEl) addrEl.textContent = loc.address || company.city;

    const refEl = document.getElementById('loc-reference');
    if (refEl) refEl.textContent = loc.reference || '';

    const schedLocEl = document.getElementById('loc-schedule');
    if (schedLocEl) schedLocEl.textContent = company.schedule || '';

    const extractedCoords = extractCoordsFromMapsUrl(loc.googleMapsUrl);

    const mapsBtn = document.getElementById('loc-maps-btn');
    if (mapsBtn) {
      const dirHref = extractedCoords
        ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(extractedCoords)}`
        : loc.directionsUrl || loc.googleMapsUrl;
      if (dirHref) mapsBtn.setAttribute('href', dirHref);
    }

    const pinLink = document.getElementById('loc-pin-link');
    if (pinLink && loc.googleMapsUrl) {
      pinLink.setAttribute('href', loc.googleMapsUrl);
    }

    const zonesList = document.getElementById('loc-zones-list');
    if (zonesList && Array.isArray(loc.localZones)) {
      zonesList.innerHTML = loc.localZones.map((z) => `<li>${escapeHtml(z)}</li>`).join('');
    }

    const natShipEl = document.getElementById('loc-national-shipping');
    if (natShipEl && loc.nationalShipping) {
      natShipEl.textContent = loc.nationalShipping;
    }

    const mapIframe = document.getElementById('loc-map-iframe');
    if (mapIframe) {
      const rawQuery = loc.embedQuery || extractedCoords || 'La Paz, Bolivia';
      const isCoord = /^-?\d+\.\d+\s*,\s*-?\d+\.\d+$/.test(String(rawQuery).trim());
      const zoom = Number(loc.embedZoom) || (isCoord ? 17 : 14);
      const q = encodeURIComponent(String(rawQuery).trim());
      mapIframe.src = `https://maps.google.com/maps?q=${q}&hl=es&z=${zoom}&output=embed`;
    }
  }

  const cityEl = document.getElementById('footer-city');
  if (cityEl && company.city) cityEl.textContent = company.city;

  const schedEl = document.getElementById('footer-schedule');
  if (schedEl && company.schedule) schedEl.textContent = company.schedule;

  // Redes Sociales
  const socialGrid = document.getElementById('social-cards-grid');
  if (socialGrid && Array.isArray(company.socials)) {
    socialGrid.innerHTML = company.socials
      .map((s) => {
        const icon = SOCIAL_ICONS[s.id] || SOCIAL_ICONS.whatsapp;
        return `
          <a href="${escapeHtml(s.url)}" target="_blank" rel="noopener noreferrer" class="social-card social-${escapeHtml(s.id)}">
            <div class="social-card-top">
              <span class="social-icon-box" aria-hidden="true">${icon}</span>
              <span class="social-arrow" aria-hidden="true">↗</span>
            </div>
            <div class="social-card-body">
              <h3>${escapeHtml(s.platform)}</h3>
              <span class="social-handle mono-text">${escapeHtml(s.handle)}</span>
              <p>${escapeHtml(s.description)}</p>
            </div>
            <span class="social-cta">${escapeHtml(s.cta)}</span>
          </a>
        `;
      })
      .join('');
  }
}

export function renderPortfolioSection(portfolio) {
  if (!portfolio) return;

  const filterBar = document.getElementById('filter-bar');
  const grid = document.getElementById('portfolio-grid');
  const items = Array.isArray(portfolio.items) ? portfolio.items : [];

  if (filterBar && Array.isArray(portfolio.categories)) {
    filterBar.innerHTML = portfolio.categories
      .map((cat, idx) => {
        const isAll = cat.id === 'all';
        const label = isAll ? `${cat.label} (${items.length})` : cat.label;
        const activeClass = idx === 0 ? 'is-active' : '';
        return `<button class="filter-btn ${activeClass}" data-filter="${escapeHtml(cat.id)}" role="tab" aria-selected="${idx === 0}">${escapeHtml(label)}</button>`;
      })
      .join('');
  }

  if (grid) {
    grid.innerHTML = items
      .map((item) => {
        const posClass = item.imagePosition && item.imagePosition !== 'center' ? item.imagePosition : '';
        const specs = item.specs || {};
        const webpSrc = item.image || '';
        const fallbackSrc = item.imageFallback || webpSrc;
        const isWebp = webpSrc.toLowerCase().endsWith('.webp');

        const pictureHtml = isWebp
          ? `<picture>
               <source srcset="${escapeHtml(webpSrc)}" type="image/webp" />
               <img src="${escapeHtml(fallbackSrc)}" alt="${escapeHtml(item.alt || item.title)}" class="${escapeHtml(posClass)}" loading="lazy" decoding="async" />
             </picture>`
          : `<img src="${escapeHtml(webpSrc)}" alt="${escapeHtml(item.alt || item.title)}" class="${escapeHtml(posClass)}" loading="lazy" decoding="async" />`;

        return `
          <article
            class="work-card reveal"
            data-category="${escapeHtml(item.category)}"
            data-material="${escapeHtml(specs.material || '')}"
            data-size="${escapeHtml(specs.scope || '')}"
            data-finish="${escapeHtml(specs.detail || '')}"
            data-quote-key="${escapeHtml(item.quoteKey || 'toldo')}"
            data-full-img="${escapeHtml(webpSrc)}"
          >
            <button class="work-card-trigger" type="button" aria-label="Ampliar proyecto ${escapeHtml(item.title)}">
              <div class="work-media">
                ${pictureHtml}
                <span class="work-badge">${escapeHtml(item.badge)}</span>
                <span class="work-zoom" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/><path d="M11 8v6"/><path d="M8 11h6"/></svg>
                </span>
              </div>
              <div class="work-body">
                <div class="work-meta mono-text">${escapeHtml(item.meta)}</div>
                <h3 class="work-title">${escapeHtml(item.title)}</h3>
                <p class="work-desc">${escapeHtml(item.description)}</p>
              </div>
            </button>
          </article>
        `;
      })
      .join('');
  }
}

export function renderAboutAndMaterials(catalog) {
  if (!catalog) return;

  const leadEl = document.getElementById('about-lead');
  if (leadEl && catalog.aboutLead) {
    leadEl.textContent = catalog.aboutLead;
  }

  const servicesGrid = document.getElementById('services-grid');
  if (servicesGrid && Array.isArray(catalog.services)) {
    servicesGrid.innerHTML = catalog.services
      .map((srv) => {
        const icon = SERVICE_ICONS[srv.icon] || SERVICE_ICONS.billboard;
        const wideClass = srv.wide ? 'service-pill-wide' : '';
        return `
          <div class="service-pill ${wideClass}">
            <div class="service-icon" aria-hidden="true">${icon}</div>
            <div>
              <h3>${escapeHtml(srv.title)}</h3>
              <p>${escapeHtml(srv.description)}</p>
            </div>
          </div>
        `;
      })
      .join('');
  }

  const materialsGrid = document.getElementById('materials-grid');
  if (materialsGrid && Array.isArray(catalog.materials)) {
    materialsGrid.innerHTML = catalog.materials
      .map((mat) => {
        const tags = (mat.tags || []).map((t) => `<span>${escapeHtml(t)}</span>`).join('');
        return `
          <article class="material-card">
            <div class="material-swatch ${escapeHtml(mat.swatchClass)}" aria-hidden="true">
              <span class="mono-text">${escapeHtml(mat.swatchCode)}</span>
            </div>
            <h4>${escapeHtml(mat.title)}</h4>
            <p>${escapeHtml(mat.description)}</p>
            <div class="material-tags">${tags}</div>
          </article>
        `;
      })
      .join('');
  }

  const processStrip = document.getElementById('process-strip');
  if (processStrip && Array.isArray(catalog.processSteps)) {
    processStrip.innerHTML = catalog.processSteps
      .map(
        (step) => `
          <div class="process-step">
            <span class="process-num mono-text">${escapeHtml(step.num)}</span>
            <div>
              <strong>${escapeHtml(step.title)}</strong>
              <span>${escapeHtml(step.description)}</span>
            </div>
          </div>
        `
      )
      .join('');
  }
}
