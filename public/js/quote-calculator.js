/**
 * Módulo del Cotizador Rápido, Simulador Proporcional y Subida de Foto de Local/Boceto.
 */

import { compressImageToWebpDataUrl, uploadQuotePhotoDataUrl, submitQuoteRecord } from './api.js';

export function initQuoteCalculator({ company, catalog }) {
  const whatsappNumber = company?.whatsapp?.number || '59169736133';
  const materialsMap = catalog?.quoteMaterials || {};
  const presets = catalog?.quotePresets || [];

  const matContainer = document.getElementById('quote-material-options');
  const presetsContainer = document.getElementById('quote-presets');
  const widthInput = document.getElementById('input-width');
  const heightInput = document.getElementById('input-height');
  const valWidth = document.getElementById('val-width');
  const valHeight = document.getElementById('val-height');
  const extraFinish = document.getElementById('extra-finish');
  const extraDesign = document.getElementById('extra-design');
  const extraInstall = document.getElementById('extra-install');
  const noteInput = document.getElementById('quote-note-input');

  // Controles de subida de foto del local / boceto
  const photoInput = document.getElementById('quote-photo-input');
  const photoDropLabel = document.getElementById('quote-photo-label');
  const photoPreviewBox = document.getElementById('quote-photo-preview');
  const photoThumb = document.getElementById('quote-photo-thumb');
  const photoStatus = document.getElementById('quote-photo-status');
  const photoRemoveBtn = document.getElementById('quote-photo-remove');

  const bpRect = document.getElementById('blueprint-rect');
  const bpWidthLabel = document.getElementById('bp-width-label');
  const bpHeightLabel = document.getElementById('bp-height-label');
  const bpMaterialLabel = document.getElementById('bp-material-label');
  const bpAreaLabel = document.getElementById('bp-area-label');
  const quoteUseText = document.getElementById('quote-use-text');
  const quoteAreaText = document.getElementById('quote-area-text');
  const whatsappBtn = document.getElementById('whatsapp-quote-btn');
  const copyBtn = document.getElementById('copy-quote-btn');
  const copyLabel = document.getElementById('copy-quote-label');

  const materialKeys = Object.keys(materialsMap);
  let selectedKey = materialKeys[0] || 'toldo';
  let uploadedPhotoUrl = null;

  if (matContainer && materialKeys.length) {
    matContainer.innerHTML = materialKeys
      .map((key, idx) => {
        const item = materialsMap[key];
        const isSelected = idx === 0;
        return `<button type="button" class="mat-opt ${isSelected ? 'is-selected' : ''}" data-key="${key}" role="radio" aria-checked="${isSelected}">${item.label}</button>`;
      })
      .join('');
  }

  if (presetsContainer && presets.length) {
    presetsContainer.innerHTML = presets
      .map((p) => `<button type="button" class="preset-chip" data-w="${p.w}" data-h="${p.h}">${p.label}</button>`)
      .join('');
  }

  const getSelectedExtras = () => {
    const extras = [];
    if (extraFinish?.checked) extras.push('Estructura / acabado');
    if (extraDesign?.checked) extras.push('Diseño gráfico');
    if (extraInstall?.checked) extras.push('Instalación en sitio');
    return extras;
  };

  const buildQuoteMessage = () => {
    const mat = materialsMap[selectedKey] || { name: 'Trabajo publicitario' };
    const w = parseFloat(widthInput.value);
    const h = parseFloat(heightInput.value);
    const area = (w * h).toFixed(2);
    const extras = getSelectedExtras();
    const extrasText = extras.length ? extras.join(', ') : 'Solo fabricación/impresión';
    const note = (noteInput?.value || '').trim();

    let msg =
      `Hola Arte Creativo, me gustaría cotizar:\n` +
      `• Trabajo: ${mat.name}\n` +
      `• Medidas aprox.: ${w.toFixed(1)} m × ${h.toFixed(1)} m (${area} m²)\n` +
      `• Extras: ${extrasText}\n`;

    if (note) {
      msg += `• Detalle: ${note}\n`;
    }
    if (uploadedPhotoUrl) {
      msg += `• Foto de referencia / local: ${window.location.origin}${uploadedPhotoUrl}\n`;
    }

    msg += `¿Me podrían indicar presupuesto y tiempo de entrega?`;
    return msg;
  };

  const updateQuoteUI = () => {
    if (!widthInput || !heightInput || !bpRect) return;

    const mat = materialsMap[selectedKey] || {
      short: 'PROYECTO',
      use: 'Publicidad visual a medida',
      gradient: 'linear-gradient(135deg, rgba(227, 6, 19, 0.42), rgba(17, 18, 22, 0.92))',
    };

    const w = parseFloat(widthInput.value);
    const h = parseFloat(heightInput.value);
    const area = w * h;

    valWidth.textContent = `${w.toFixed(1)} m`;
    valHeight.textContent = `${h.toFixed(1)} m`;
    bpWidthLabel.textContent = `${w.toFixed(1)} m`;
    bpHeightLabel.textContent = `${h.toFixed(1)} m`;
    bpMaterialLabel.textContent = mat.short;
    bpAreaLabel.textContent = `${area.toFixed(1)} m²`;
    quoteUseText.textContent = mat.use;
    quoteAreaText.textContent = `${area.toFixed(2)} m² (${w.toFixed(1)} × ${h.toFixed(1)} m)`;

    const maxW = 240;
    const maxH = 148;
    const ratio = w / h;
    let rectW = maxW;
    let rectH = rectW / ratio;
    if (rectH > maxH) {
      rectH = maxH;
      rectW = rectH * ratio;
    }
    rectW = Math.max(115, Math.min(maxW, rectW));
    rectH = Math.max(76, Math.min(maxH, rectH));

    bpRect.style.width = `${Math.round(rectW)}px`;
    bpRect.style.height = `${Math.round(rectH)}px`;
    bpRect.style.background = mat.gradient;

    const msg = buildQuoteMessage();
    if (whatsappBtn) {
      whatsappBtn.href = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(msg)}`;
    }
  };

  const selectMaterial = (key) => {
    if (!materialsMap[key]) return;
    selectedKey = key;
    matContainer?.querySelectorAll('.mat-opt').forEach((btn) => {
      const selected = btn.dataset.key === key;
      btn.classList.toggle('is-selected', selected);
      btn.setAttribute('aria-checked', String(selected));
    });
    updateQuoteUI();
  };

  matContainer?.addEventListener('click', (e) => {
    const btn = e.target.closest('.mat-opt');
    if (btn) selectMaterial(btn.dataset.key);
  });

  presetsContainer?.addEventListener('click', (e) => {
    const chip = e.target.closest('.preset-chip');
    if (chip && widthInput && heightInput) {
      widthInput.value = chip.dataset.w;
      heightInput.value = chip.dataset.h;
      updateQuoteUI();
    }
  });

  [widthInput, heightInput, extraFinish, extraDesign, extraInstall, noteInput].forEach((el) => {
    el?.addEventListener('input', updateQuoteUI);
    el?.addEventListener('change', updateQuoteUI);
  });

  // Subida y compresión automática de la foto del local / boceto desde celular o PC
  photoInput?.addEventListener('change', async () => {
    const file = photoInput.files?.[0];
    if (!file) return;

    if (photoDropLabel) photoDropLabel.hidden = true;
    if (photoPreviewBox) photoPreviewBox.hidden = false;
    if (photoStatus) photoStatus.textContent = 'Optimizando y adjuntando foto...';

    try {
      const webpDataUrl = await compressImageToWebpDataUrl(file, 1400, 0.82);
      if (photoThumb) photoThumb.src = webpDataUrl;
      const savedUrl = await uploadQuotePhotoDataUrl(webpDataUrl);
      uploadedPhotoUrl = savedUrl;
      if (photoStatus) photoStatus.textContent = '✓ Foto adjuntada lista para enviar';
      updateQuoteUI();
    } catch (err) {
      uploadedPhotoUrl = null;
      if (photoStatus) photoStatus.textContent = err.message || 'No se pudo adjuntar la foto';
    }
  });

  photoRemoveBtn?.addEventListener('click', () => {
    uploadedPhotoUrl = null;
    if (photoInput) photoInput.value = '';
    if (photoThumb) photoThumb.src = '';
    if (photoPreviewBox) photoPreviewBox.hidden = true;
    if (photoDropLabel) photoDropLabel.hidden = false;
    updateQuoteUI();
  });

  whatsappBtn?.addEventListener('click', () => {
    const mat = materialsMap[selectedKey] || {};
    submitQuoteRecord({
      materialKey: selectedKey,
      materialName: mat.name || selectedKey,
      width: parseFloat(widthInput.value),
      height: parseFloat(heightInput.value),
      extras: getSelectedExtras(),
      customerNote: (noteInput?.value || '').trim(),
      photoUrl: uploadedPhotoUrl,
    });
  });

  copyBtn?.addEventListener('click', async () => {
    const text = buildQuoteMessage();
    try {
      await navigator.clipboard.writeText(text);
      if (copyLabel) copyLabel.textContent = '¡Copiado!';
      setTimeout(() => {
        if (copyLabel) copyLabel.textContent = 'Copiar';
      }, 2000);
    } catch {
      if (copyLabel) copyLabel.textContent = 'Listo';
    }
  });

  updateQuoteUI();
  return { selectMaterial };
}
