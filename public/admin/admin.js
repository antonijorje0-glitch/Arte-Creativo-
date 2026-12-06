import { compressImageToWebpDataUrl } from '/js/api.js';

const loginScreen = document.getElementById('login-screen');
const adminShell = document.getElementById('admin-shell');
const loginForm = document.getElementById('login-form');
const loginPwInput = document.getElementById('login-password');
const loginError = document.getElementById('login-error');
const togglePwBtn = document.getElementById('toggle-pw-btn');
const logoutBtn = document.getElementById('logout-btn');
const toastEl = document.getElementById('toast');

let currentSiteBundle = null;
let pendingWebpDataUrl = null;

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.hidden = false;
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => {
    toastEl.hidden = true;
  }, 3200);
}

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function apiJson(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const json = await res.json().catch(() => ({}));
  if (res.status === 401 && !url.endsWith('/login')) {
    showLoginScreen();
    throw new Error('Tu sesión expiró. Ingresa nuevamente.');
  }
  if (!res.ok || json.ok === false) {
    throw new Error(json.error || `Error (${res.status})`);
  }
  return json;
}

function showLoginScreen() {
  adminShell.hidden = true;
  loginScreen.hidden = false;
}

async function showDashboard() {
  loginScreen.hidden = true;
  adminShell.hidden = false;
  await Promise.all([loadQuotes(), loadSiteData()]);
}

// --- Pestañas ---
document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const target = btn.dataset.tab;
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('is-active', b === btn));
    document.querySelectorAll('.tab-panel').forEach((panel) => {
      panel.hidden = panel.id !== `panel-${target}`;
    });
  });
});

// --- Login / Logout ---
togglePwBtn?.addEventListener('click', () => {
  const isPw = loginPwInput.type === 'password';
  loginPwInput.type = isPw ? 'text' : 'password';
  togglePwBtn.textContent = isPw ? 'Ocultar' : 'Mostrar';
});

loginForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  loginError.hidden = true;
  try {
    await apiJson('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ password: loginPwInput.value }),
    });
    loginPwInput.value = '';
    await showDashboard();
  } catch (err) {
    loginError.textContent = err.message;
    loginError.hidden = false;
  }
});

logoutBtn?.addEventListener('click', async () => {
  await apiJson('/api/admin/logout', { method: 'POST' }).catch(() => {});
  showLoginScreen();
});

// --- 1. COTIZACIONES ---
async function loadQuotes() {
  const listEl = document.getElementById('quotes-list');
  const badgeEl = document.getElementById('quotes-badge');
  const { data: quotes } = await apiJson('/api/admin/quotes');

  const pendingCount = quotes.filter((q) => !q.attended).length;
  badgeEl.textContent = String(pendingCount);

  if (!quotes.length) {
    listEl.innerHTML = `<div class="empty-state">Aún no hay cotizaciones registradas. Cuando un cliente cotice en la página, aparecerá aquí con sus medidas y foto adjunta.</div>`;
    return;
  }

  listEl.innerHTML = quotes
    .map((q) => {
      const dateStr = new Date(q.createdAt).toLocaleString('es-BO');
      const extrasStr = (q.extras || []).length ? q.extras.join(', ') : 'Sin extras';
      const statusPill = q.attended
        ? `<span class="quote-status-pill pill-done">✓ Atendida</span>`
        : `<span class="quote-status-pill pill-pending">● Pendiente</span>`;

      const photoHtml = q.photoUrl
        ? `<a href="${esc(q.photoUrl)}" target="_blank" rel="noopener" class="quote-photo-box">
             <img src="${esc(q.photoUrl)}" alt="Foto adjunta por cliente" />
             <span>Ver foto del local / boceto en tamaño completo ↗</span>
           </a>`
        : '';

      const noteHtml = q.customerNote
        ? `<div class="quote-sub-details" style="color:#fcd34d;margin-top:4px;">Nota cliente: "${esc(q.customerNote)}"</div>`
        : '';

      return `
        <article class="quote-item-card ${q.attended ? 'is-attended' : ''}">
          <div>
            <div class="quote-meta-top">
              <span class="mono quote-id">${esc(q.id)}</span>
              ${statusPill}
              <span class="mono" style="color:var(--muted)">${esc(dateStr)}</span>
            </div>
            <h3 class="quote-main-title">${esc(q.materialName)} — ${q.widthM}m × ${q.heightM}m (${q.areaM2} m²)</h3>
            <div class="quote-sub-details">Extras solicitados: ${esc(extrasStr)}</div>
            ${noteHtml}
            ${photoHtml}
          </div>

          <div class="quote-card-actions">
            <button type="button" class="btn-outline" data-toggle-quote="${esc(q.id)}" data-next-attended="${!q.attended}">
              ${q.attended ? 'Marcar pendiente' : '✓ Marcar atendida'}
            </button>
            <button type="button" class="btn-outline btn-danger-hover" data-del-quote="${esc(q.id)}">Eliminar</button>
          </div>
        </article>
      `;
    })
    .join('');
}

document.getElementById('refresh-quotes-btn')?.addEventListener('click', () => {
  loadQuotes().then(() => showToast('Lista de cotizaciones actualizada'));
});

document.getElementById('quotes-list')?.addEventListener('click', async (e) => {
  const toggleBtn = e.target.closest('[data-toggle-quote]');
  if (toggleBtn) {
    const id = toggleBtn.dataset.toggleQuote;
    const attended = toggleBtn.dataset.nextAttended === 'true';
    await apiJson(`/api/admin/quotes/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ attended }),
    });
    await loadQuotes();
    return;
  }

  const delBtn = e.target.closest('[data-del-quote]');
  if (delBtn && confirm('¿Seguro que deseas eliminar esta cotización?')) {
    await apiJson(`/api/admin/quotes/${delBtn.dataset.delQuote}`, { method: 'DELETE' });
    await loadQuotes();
    showToast('Cotización eliminada');
  }
});

// --- 2. PORTAFOLIO Y EMPRESA ---
async function loadSiteData() {
  const res = await fetch('/api/site');
  const { data } = await res.json();
  currentSiteBundle = data;
  renderAdminPortfolio(data.portfolio.items || []);
  populateCompanyForm(data.company);
}

function renderAdminPortfolio(items) {
  document.getElementById('pf-count').textContent = String(items.length);
  const grid = document.getElementById('admin-portfolio-grid');

  grid.innerHTML = items
    .map(
      (item) => `
      <article class="admin-work-card">
        <img src="${esc(item.image)}" alt="${esc(item.title)}" loading="lazy" />
        <div class="admin-work-body">
          <span class="mono" style="color:var(--red-bright)">${esc(item.badge)}</span>
          <h4>${esc(item.title)}</h4>
          <p>${esc(item.description)}</p>
          <div class="admin-work-actions">
            <button type="button" class="btn-outline" data-edit-pf="${esc(item.id)}">Editar</button>
            <button type="button" class="btn-outline btn-danger-hover" data-del-pf="${esc(item.id)}">Eliminar</button>
          </div>
        </div>
      </article>
    `
    )
    .join('');
}

const pfForm = document.getElementById('portfolio-form');
const pfImageInput = document.getElementById('pf-image');
const pfPreviewWrap = document.getElementById('pf-preview-wrap');
const pfPreviewImg = document.getElementById('pf-preview-img');
const pfCancelBtn = document.getElementById('pf-cancel-edit-btn');

pfImageInput?.addEventListener('change', async () => {
  const file = pfImageInput.files?.[0];
  if (!file) return;
  const dataUrl = await compressImageToWebpDataUrl(file, 1360, 0.84);
  pendingWebpDataUrl = dataUrl;
  pfPreviewImg.src = dataUrl;
  pfPreviewWrap.hidden = false;
});

function resetPortfolioForm() {
  pfForm.reset();
  document.getElementById('pf-edit-id').value = '';
  pendingWebpDataUrl = null;
  pfPreviewWrap.hidden = true;
  pfCancelBtn.hidden = true;
  document.getElementById('portfolio-form-heading').textContent = 'Agregar nuevo trabajo al portafolio';
  document.getElementById('pf-submit-btn').textContent = 'Publicar trabajo en la web';
  document.getElementById('pf-image-req-hint').textContent = '(obligatoria al crear)';
}

pfCancelBtn?.addEventListener('click', resetPortfolioForm);

pfForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const editId = document.getElementById('pf-edit-id').value;
  const payload = {
    title: document.getElementById('pf-title').value,
    category: document.getElementById('pf-category').value,
    meta: document.getElementById('pf-meta').value,
    quoteKey: document.getElementById('pf-quote-key').value,
    description: document.getElementById('pf-description').value,
    specs: {
      material: document.getElementById('pf-spec-material').value,
      scope: document.getElementById('pf-spec-scope').value,
      detail: document.getElementById('pf-spec-detail').value,
    },
    ...(pendingWebpDataUrl ? { imageDataUrl: pendingWebpDataUrl } : {}),
  };

  try {
    if (editId) {
      await apiJson(`/api/admin/portfolio/${editId}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      showToast('✓ Trabajo actualizado correctamente');
    } else {
      await apiJson('/api/admin/portfolio', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      showToast('✓ Nuevo trabajo publicado en la web');
    }
    resetPortfolioForm();
    await loadSiteData();
  } catch (err) {
    alert(err.message);
  }
});

document.getElementById('admin-portfolio-grid')?.addEventListener('click', async (e) => {
  const editBtn = e.target.closest('[data-edit-pf]');
  if (editBtn) {
    const id = editBtn.dataset.editPf;
    const item = (currentSiteBundle?.portfolio?.items || []).find((x) => x.id === id);
    if (!item) return;

    document.getElementById('pf-edit-id').value = item.id;
    document.getElementById('pf-title').value = item.title;
    document.getElementById('pf-category').value = item.category;
    document.getElementById('pf-meta').value = item.meta || '';
    document.getElementById('pf-quote-key').value = item.quoteKey || 'toldo';
    document.getElementById('pf-description').value = item.description || '';
    document.getElementById('pf-spec-material').value = item.specs?.material || '';
    document.getElementById('pf-spec-scope').value = item.specs?.scope || '';
    document.getElementById('pf-spec-detail').value = item.specs?.detail || '';

    pendingWebpDataUrl = null;
    pfPreviewImg.src = item.image;
    pfPreviewWrap.hidden = false;
    pfCancelBtn.hidden = false;
    document.getElementById('portfolio-form-heading').textContent = `Editando: ${item.title}`;
    document.getElementById('pf-submit-btn').textContent = 'Guardar cambios del trabajo';
    document.getElementById('pf-image-req-hint').textContent = '(opcional: sube otra solo si deseas reemplazarla)';
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }

  const delBtn = e.target.closest('[data-del-pf]');
  if (delBtn && confirm('¿Seguro que deseas quitar este trabajo del portafolio público?')) {
    await apiJson(`/api/admin/portfolio/${delBtn.dataset.delPf}`, { method: 'DELETE' });
    await loadSiteData();
    showToast('Trabajo eliminado del portafolio');
  }
});

document.getElementById('regen-pdf-btn')?.addEventListener('click', async (e) => {
  const btn = e.currentTarget;
  btn.disabled = true;
  btn.textContent = 'Generando PDF A4...';
  try {
    const { data } = await apiJson('/api/admin/regenerate-pdf', { method: 'POST' });
    showToast(data.generated ? '✓ Catálogo PDF regenerado con éxito' : `Aviso: ${data.reason}`);
  } catch (err) {
    alert(err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = '📄 Regenerar archivo PDF ahora';
  }
});

// --- 3. FORMULARIO EMPRESA, MAPS Y CHATBOT ---
function populateCompanyForm(co) {
  if (!co) return;
  document.getElementById('co-wa-num').value = co.whatsapp?.number || '';
  document.getElementById('co-wa-disp').value = co.whatsapp?.display || '';
  document.getElementById('co-schedule').value = co.schedule || '';

  document.getElementById('co-address').value = co.location?.address || '';
  document.getElementById('co-reference').value = co.location?.reference || '';
  document.getElementById('co-maps-url').value = co.location?.googleMapsUrl || '';
  document.getElementById('co-embed-query').value = co.location?.embedQuery || '';
  document.getElementById('co-zones').value = (co.location?.localZones || []).join('\n');
  document.getElementById('co-national').value = co.location?.nationalShipping || '';

  const ig = (co.socials || []).find((s) => s.id === 'instagram');
  const fb = (co.socials || []).find((s) => s.id === 'facebook');
  document.getElementById('co-ig-url').value = ig?.url || '';
  document.getElementById('co-fb-url').value = fb?.url || '';

  document.getElementById('co-clients').value = (co.clients || [])
    .map((c) => `${c.name} | ${c.sector}`)
    .join('\n');

  document.getElementById('co-bot-enabled').checked = Boolean(co.chatbot?.enabled);
  document.getElementById('co-bot-script').value = co.chatbot?.embedScriptUrl || '';
  document.getElementById('co-bot-webhook').value = co.chatbot?.webhookUrl || '';
}

document.getElementById('company-form')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const co = currentSiteBundle?.company || {};
  const waNum = document.getElementById('co-wa-num').value.replace(/\D/g, '');
  const waDisp = document.getElementById('co-wa-disp').value.trim();

  const socials = (co.socials || []).map((s) => {
    if (s.id === 'whatsapp') {
      return {
        ...s,
        handle: `${waDisp} · Bolivia`,
        url: `https://wa.me/${waNum}?text=${encodeURIComponent('Hola Arte Creativo, quiero ver más trabajos recientes y cotizar un proyecto.')}`,
      };
    }
    if (s.id === 'instagram') {
      return { ...s, url: document.getElementById('co-ig-url').value.trim() || s.url };
    }
    if (s.id === 'facebook') {
      return { ...s, url: document.getElementById('co-fb-url').value.trim() || s.url };
    }
    return s;
  });

  const prevClientsByName = new Map(
    (co.clients || []).map((c) => [String(c.name || '').trim().toLowerCase(), c])
  );

  const clients = document
    .getElementById('co-clients')
    .value.split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [name, ...rest] = line.split('|');
      const cleanName = (name || '').trim();
      const prev = prevClientsByName.get(cleanName.toLowerCase()) || {};
      return {
        ...prev,
        name: cleanName,
        sector: rest.join('|').trim() || prev.sector || 'Cliente Corporativo',
      };
    });

  const localZones = document
    .getElementById('co-zones')
    .value.split('\n')
    .map((z) => z.trim())
    .filter(Boolean);

  const mapsUrlVal = document.getElementById('co-maps-url').value.trim();
  let embedVal = document.getElementById('co-embed-query').value.trim();
  const placeMatch = mapsUrlVal.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) || mapsUrlVal.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (placeMatch && (!embedVal || embedVal === 'La+Paz,Bolivia' || embedVal === 'La Paz, Bolivia')) {
    embedVal = `${placeMatch[1]},${placeMatch[2]}`;
  }

  await apiJson('/api/admin/company', {
    method: 'PUT',
    body: JSON.stringify({
      schedule: document.getElementById('co-schedule').value,
      whatsapp: {
        number: waNum,
        display: waDisp,
        shortDisplay: waNum.replace(/^591/, '') || waNum,
      },
      location: {
        address: document.getElementById('co-address').value,
        reference: document.getElementById('co-reference').value,
        googleMapsUrl: mapsUrlVal,
        directionsUrl: placeMatch ? `https://www.google.com/maps/dir/?api=1&destination=${placeMatch[1]},${placeMatch[2]}` : (co.location?.directionsUrl || mapsUrlVal),
        embedQuery: embedVal,
        embedZoom: placeMatch || /^-?\d+\.\d+\s*,\s*-?\d+\.\d+$/.test(embedVal) ? 17 : 14,
        localZones,
        nationalShipping: document.getElementById('co-national').value,
      },
      socials,
      clients,
      chatbot: {
        enabled: document.getElementById('co-bot-enabled').checked,
        embedScriptUrl: document.getElementById('co-bot-script').value,
        webhookUrl: document.getElementById('co-bot-webhook').value,
      },
    }),
  });

  await loadSiteData();
  showToast('✓ Configuración de empresa guardada');
});

// --- 4. CAMBIAR CONTRASEÑA ---
document.getElementById('password-form')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await apiJson('/api/admin/password', {
      method: 'POST',
      body: JSON.stringify({
        currentPassword: document.getElementById('sec-current').value,
        newPassword: document.getElementById('sec-new').value,
      }),
    });
    e.target.reset();
    showToast('✓ Contraseña actualizada con éxito');
  } catch (err) {
    alert(err.message);
  }
});

// --- Arranque inicial ---
(async () => {
  try {
    const { authenticated } = await apiJson('/api/admin/me');
    if (authenticated) {
      await showDashboard();
    } else {
      showLoginScreen();
    }
  } catch {
    showLoginScreen();
  }
})();
