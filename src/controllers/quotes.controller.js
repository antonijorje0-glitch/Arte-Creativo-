/**
 * Controlador público de Cotizaciones (permite adjuntar foto comprimida desde el celular).
 */
const quotesRepo = require('../repositories/quotes.repository');
const { saveQuoteAttachment } = require('../services/upload.service');
const { isAuthenticatedRequest } = require('../services/auth.service');
const { sendJson } = require('./catalog.controller');

const MAX_BODY_BYTES = 8 * 1024 * 1024; // 8 MB máx. para soportar imagen adjunta

function readJsonBody(req, maxBytes = MAX_BODY_BYTES) {
  return new Promise((resolve, reject) => {
    let raw = '';
    let bytes = 0;

    req.on('data', (chunk) => {
      bytes += chunk.length;
      if (bytes > maxBytes) {
        const err = new Error('El archivo adjunto supera el tamaño permitido');
        err.statusCode = 413;
        req.destroy();
        reject(err);
        return;
      }
      raw += chunk.toString('utf-8');
    });

    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        const err = new Error('JSON inválido');
        err.statusCode = 400;
        reject(err);
      }
    });

    req.on('error', reject);
  });
}

function isLocalRequest(req) {
  const remote = req.socket?.remoteAddress || '';
  const forwarded = req.headers['x-forwarded-for'] || req.headers['cf-connecting-ip'];
  if (forwarded) return false;
  return remote === '127.0.0.1' || remote === '::1' || remote === '::ffff:127.0.0.1';
}

async function uploadQuotePhoto(req, res) {
  const body = await readJsonBody(req);
  if (!body.photoDataUrl) {
    sendJson(res, 400, { ok: false, error: 'No se recibió imagen' });
    return;
  }
  const photoUrl = await saveQuoteAttachment(body.photoDataUrl);
  sendJson(res, 201, { ok: true, photoUrl });
}

async function createQuote(req, res) {
  const body = await readJsonBody(req);
  let photoUrl = body.photoUrl || null;
  if (!photoUrl && body.photoDataUrl) {
    photoUrl = await saveQuoteAttachment(body.photoDataUrl);
  }

  const saved = await quotesRepo.createQuote({
    ...body,
    photoUrl,
  });

  sendJson(res, 201, { ok: true, data: saved });
}

async function listQuotes(req, res) {
  const isAdmin = await isAuthenticatedRequest(req);
  if (!isAdmin && !isLocalRequest(req)) {
    sendJson(res, 403, { ok: false, error: 'Acceso restringido al administrador' });
    return;
  }
  const items = await quotesRepo.listQuotes(200);
  sendJson(res, 200, { ok: true, count: items.length, data: items });
}

module.exports = {
  readJsonBody,
  uploadQuotePhoto,
  createQuote,
  listQuotes,
};
