/**
 * Controlador Privado de Administración (/api/admin/*).
 * Protegido mediante cookie HttpOnly firmada.
 */
const authService = require('../services/auth.service');
const catalogRepo = require('../repositories/catalog.repository');
const quotesRepo = require('../repositories/quotes.repository');
const { savePortfolioImage, deleteUploadIfExists } = require('../services/upload.service');
const { generateCatalogPdf } = require('../services/pdf.service');
const { sendJson } = require('./catalog.controller');
const { readJsonBody } = require('./quotes.controller');

function getClientIp(req) {
  return String(
    req.headers['cf-connecting-ip'] ||
      req.headers['x-forwarded-for'] ||
      req.socket?.remoteAddress ||
      'unknown'
  );
}

async function requireAdmin(req, res) {
  const ok = await authService.isAuthenticatedRequest(req);
  if (!ok) {
    sendJson(res, 401, { ok: false, error: 'Sesión no iniciada o expirada' });
    return false;
  }
  return true;
}

async function login(req, res) {
  const ip = getClientIp(req);
  if (!authService.checkRateLimit(ip)) {
    sendJson(res, 429, { ok: false, error: 'Demasiados intentos fallidos. Espera 10 minutos.' });
    return;
  }

  const body = await readJsonBody(req, 32 * 1024);
  const valid = await authService.verifyPassword(body.password || '');
  if (!valid) {
    authService.recordFailedAttempt(ip);
    sendJson(res, 401, { ok: false, error: 'Contraseña incorrecta' });
    return;
  }

  authService.clearAttempts(ip);
  const token = await authService.createSessionToken();
  res.setHeader('Set-Cookie', authService.buildSessionCookie(token));
  sendJson(res, 200, { ok: true });
}

async function logout(_req, res) {
  res.setHeader('Set-Cookie', authService.buildLogoutCookie());
  sendJson(res, 200, { ok: true });
}

async function sessionStatus(req, res) {
  const authenticated = await authService.isAuthenticatedRequest(req);
  sendJson(res, 200, { ok: true, authenticated });
}

async function updatePassword(req, res) {
  if (!(await requireAdmin(req, res))) return;
  const body = await readJsonBody(req, 32 * 1024);
  await authService.changePassword(body.currentPassword, body.newPassword);
  const newToken = await authService.createSessionToken();
  res.setHeader('Set-Cookie', authService.buildSessionCookie(newToken));
  sendJson(res, 200, { ok: true });
}

async function getQuotes(req, res) {
  if (!(await requireAdmin(req, res))) return;
  const items = await quotesRepo.listQuotes(200);
  sendJson(res, 200, { ok: true, data: items });
}

async function toggleQuoteAttended(req, res, id) {
  if (!(await requireAdmin(req, res))) return;
  const body = await readJsonBody(req, 16 * 1024);
  const updated = await quotesRepo.setQuoteAttended(id, body.attended);
  sendJson(res, 200, { ok: true, data: updated });
}

async function removeQuote(req, res, id) {
  if (!(await requireAdmin(req, res))) return;
  const removed = await quotesRepo.deleteQuote(id);
  if (removed?.photoUrl) {
    await deleteUploadIfExists(removed.photoUrl);
  }
  sendJson(res, 200, { ok: true });
}

function triggerBackgroundPdfRefresh(port) {
  generateCatalogPdf(port).catch(() => {});
}

async function createPortfolioProject(req, res) {
  if (!(await requireAdmin(req, res))) return;
  const body = await readJsonBody(req);
  if (!body.imageDataUrl) {
    sendJson(res, 400, { ok: false, error: 'Debes seleccionar una fotografía del proyecto' });
    return;
  }

  const imageUrl = await savePortfolioImage(body.imageDataUrl, body.title || 'trabajo');
  const created = await catalogRepo.addPortfolioItem({
    ...body,
    image: imageUrl,
  });

  triggerBackgroundPdfRefresh(req.appPort);
  sendJson(res, 201, { ok: true, data: created });
}

async function editPortfolioProject(req, res, id) {
  if (!(await requireAdmin(req, res))) return;
  const body = await readJsonBody(req);

  let imageUrl = undefined;
  if (body.imageDataUrl) {
    imageUrl = await savePortfolioImage(body.imageDataUrl, body.title || id);
  }

  const updated = await catalogRepo.updatePortfolioItem(id, {
    ...body,
    ...(imageUrl ? { image: imageUrl } : {}),
  });

  triggerBackgroundPdfRefresh(req.appPort);
  sendJson(res, 200, { ok: true, data: updated });
}

async function removePortfolioProject(req, res, id) {
  if (!(await requireAdmin(req, res))) return;
  await catalogRepo.deletePortfolioItem(id);
  triggerBackgroundPdfRefresh(req.appPort);
  sendJson(res, 200, { ok: true });
}

async function saveCompanySettings(req, res) {
  if (!(await requireAdmin(req, res))) return;
  const body = await readJsonBody(req, 256 * 1024);
  const updated = await catalogRepo.updateCompany(body);
  triggerBackgroundPdfRefresh(req.appPort);
  sendJson(res, 200, { ok: true, data: updated });
}

async function rebuildPdfNow(req, res) {
  if (!(await requireAdmin(req, res))) return;
  const result = await generateCatalogPdf(req.appPort);
  sendJson(res, 200, { ok: true, data: result });
}

module.exports = {
  login,
  logout,
  sessionStatus,
  updatePassword,
  getQuotes,
  toggleQuoteAttended,
  removeQuote,
  createPortfolioProject,
  editPortfolioProject,
  removePortfolioProject,
  saveCompanySettings,
  rebuildPdfNow,
};
