/**
 * Servicio Generador del Catálogo Corporativo en PDF (1 clic).
 */
const fs = require('fs');
const fsp = require('fs/promises');
const path = require('path');
const os = require('os');
const { spawn } = require('child_process');
const env = require('../config/env');

function findBrowserBinary() {
  const candidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  ];
  return candidates.find((p) => fs.existsSync(p)) || null;
}

async function generateCatalogPdf(serverPort = env.PORT) {
  const browserBin = findBrowserBinary();
  if (!browserBin) {
    return { generated: false, reason: 'No se encontró navegador Chromium local' };
  }

  await fsp.mkdir(env.DOCS_DIR, { recursive: true });
  const pdfOutPath = path.join(env.DOCS_DIR, 'Catalogo-Arte-Creativo.pdf');
  const tempPdfPath = path.join(env.DOCS_DIR, `Catalogo-temp-${Date.now()}.pdf`);
  const tempProfile = path.join(os.tmpdir(), `ac-pdf-profile-${Date.now()}`);
  await fsp.mkdir(tempProfile, { recursive: true });

  const targetUrl = `http://127.0.0.1:${serverPort}/catalogo/?pdf=1`;

  return new Promise((resolve) => {
    const args = [
      '--headless=new',
      '--disable-gpu',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-extensions',
      '--disable-background-networking',
      '--disable-sync',
      '--no-pdf-header-footer',
      `--user-data-dir=${tempProfile}`,
      `--print-to-pdf=${tempPdfPath}`,
      targetUrl,
    ];

    const proc = spawn(browserBin, args, { stdio: 'ignore' });

    const timeout = setTimeout(() => {
      try { proc.kill(); } catch {}
      resolve({ generated: false, reason: 'Tiempo de espera agotado al generar PDF' });
    }, 50000);

    proc.on('exit', async () => {
      clearTimeout(timeout);
      try {
        const stat = await fsp.stat(tempPdfPath);
        if (stat.size > 5000) {
          await fsp.rename(tempPdfPath, pdfOutPath);
          await fsp.rm(tempProfile, { recursive: true, force: true }).catch(() => {});
          resolve({ generated: true, sizeBytes: stat.size, path: '/assets/docs/Catalogo-Arte-Creativo.pdf' });
          return;
        }
      } catch {
        // Falló generación temporal
      }
      await fsp.rm(tempProfile, { recursive: true, force: true }).catch(() => {});
      resolve({ generated: false, reason: 'No se pudo escribir el archivo PDF' });
    });

    proc.on('error', (err) => {
      clearTimeout(timeout);
      resolve({ generated: false, reason: err.message });
    });
  });
}

module.exports = { generateCatalogPdf };
