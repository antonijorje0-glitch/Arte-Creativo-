/**
 * Cliente API del Frontend.
 */

export async function fetchSiteBundle() {
  const response = await fetch('/api/site', {
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) {
    throw new Error(`Error al cargar datos del sitio (${response.status})`);
  }
  const json = await response.json();
  return json.data;
}

/**
 * Comprime una imagen seleccionada desde celular/PC a WebP ligero (máx. 1400px)
 * para que suba rápido incluso con datos móviles lentos.
 */
export function compressImageToWebpDataUrl(file, maxDim = 1400, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la imagen'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Archivo de imagen no válido'));
      img.onload = () => {
        let w = img.naturalWidth;
        let h = img.naturalHeight;
        if (Math.max(w, h) > maxDim) {
          if (w >= h) {
            h = Math.round(h * (maxDim / w));
            w = maxDim;
          } else {
            w = Math.round(w * (maxDim / h));
            h = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        let dataUrl = canvas.toDataURL('image/webp', quality);
        if (!dataUrl.startsWith('data:image/webp')) {
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }
        resolve(dataUrl);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export async function uploadQuotePhotoDataUrl(photoDataUrl) {
  const response = await fetch('/api/quotes/photo', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ photoDataUrl }),
  });
  const json = await response.json();
  if (!response.ok || !json.ok) {
    throw new Error(json.error || 'Error al subir fotografía');
  }
  return json.photoUrl;
}

export function submitQuoteRecord(payload) {
  try {
    fetch('/api/quotes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Silencioso si falla red
  }
}
