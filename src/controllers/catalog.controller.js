/**
 * Controlador del Catálogo Web
 */
const catalogRepo = require('../repositories/catalog.repository');

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

async function getSiteData(_req, res) {
  const bundle = await catalogRepo.getSiteBundle();
  sendJson(res, 200, { ok: true, data: bundle });
}

async function getPortfolio(req, res) {
  const urlObj = new URL(req.url, 'http://localhost');
  const category = urlObj.searchParams.get('category') || 'all';
  const portfolio = await catalogRepo.getPortfolio(category);
  sendJson(res, 200, { ok: true, data: portfolio });
}

module.exports = {
  sendJson,
  getSiteData,
  getPortfolio,
};
