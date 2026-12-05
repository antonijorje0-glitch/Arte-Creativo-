/**
 * Servicio seguro de guardado de imágenes subidas (cotizaciones de clientes y portafolio /admin).
 * Valida estrictamente cabeceras MIME y tamaño máximo antes de escribir en disco.
 */
const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');
const env = require('../config/env');

const ALLOWED_IMAGE_MIMES = {
  'image/webp': '.webp',
  'image/jpeg': '.jpg',
  'image/png': '.png',
};

const MAX_IMAGE_BYTES = 6 * 1024 * 1024; // 6 MB máx.

function parseDataUrl(dataUrl) {
  if (typeof dataUrl !== 'string') {
    const err = new Error('Formato de imagen inválido');
    err.statusCode = 400;
    throw err;
  }
  const match = dataUrl.match(/^data:(image\/(?:webp|jpeg|png));base64,([A-Za-z0-9+/=\s]+)$/);
  if (!match) {
    const err = new Error('Solo se permiten imágenes JPG, PNG o WebP válidas');
    err.statusCode = 400;
    throw err;
  }

  const mime = match[1];
  const ext = ALLOWED_IMAGE_MIMES[mime];
  const buffer = Buffer.from(match[2], 'base64');

  if (!buffer.length || buffer.length > MAX_IMAGE_BYTES) {
    const err = new Error('La imagen supera el límite permitido de 6 MB');
    err.statusCode = 413;
    throw err;
  }

  return { mime, ext, buffer };
}

/**
 * Guarda la foto del local o boceto adjuntada por un cliente en el cotizador.
 * Usa un token aleatorio imposible de adivinar y la expone en /uploads/<archivo>
 * para que el dueño pueda abrirla directo desde el mensaje de WhatsApp o desde /admin.
 */
async function saveQuoteAttachment(dataUrl) {
  const { ext, buffer } = parseDataUrl(dataUrl);
  await fs.mkdir(env.UPLOADS_DIR, { recursive: true });
  const token = crypto.randomBytes(12).toString('hex');
  const filename = `cot-${token}${ext}`;
  const fullPath = path.join(env.UPLOADS_DIR, filename);
  await fs.writeFile(fullPath, buffer);
  return `/uploads/${filename}`;
}

/**
 * Guarda la imagen de un proyecto del portafolio subida por el administrador en /admin.
 */
async function savePortfolioImage(dataUrl, slugHint = 'proyecto') {
  const { ext, buffer } = parseDataUrl(dataUrl);
  const portfolioDir = path.join(env.PUBLIC_DIR, 'assets', 'portfolio');
  await fs.mkdir(portfolioDir, { recursive: true });

  const safeSlug = String(slugHint)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36) || 'trabajo';

  const shortHex = crypto.randomBytes(3).toString('hex');
  const filename = `${safeSlug}-${shortHex}${ext}`;
  const fullPath = path.join(portfolioDir, filename);
  await fs.writeFile(fullPath, buffer);
  return `/assets/portfolio/${filename}`;
}

async function deleteUploadIfExists(uploadUrl) {
  if (!uploadUrl || !uploadUrl.startsWith('/uploads/')) return;
  const fname = path.basename(uploadUrl);
  if (!/^cot-[a-f0-9]{24}\.(webp|jpg|png)$/.test(fname)) return;
  try {
    await fs.unlink(path.join(env.UPLOADS_DIR, fname));
  } catch {
    // Ignorar si ya no existe
  }
}

module.exports = {
  saveQuoteAttachment,
  savePortfolioImage,
  deleteUploadIfExists,
};
