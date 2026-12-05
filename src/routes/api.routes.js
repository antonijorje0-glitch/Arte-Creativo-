/**
 * Enrutador REST de la API (/api/*)
 */
const catalogController = require('../controllers/catalog.controller');
const quotesController = require('../controllers/quotes.controller');
const adminController = require('../controllers/admin.controller');
const { sendJson } = catalogController;

async function handleApiRequest(req, res) {
  const pathname = (req.url || '/').split('?')[0];
  const method = req.method || 'GET';

  try {
    // --- Rutas Públicas ---
    if (method === 'GET' && pathname === '/api/health') {
      sendJson(res, 200, { ok: true, service: 'arte-creativo-api', timestamp: new Date().toISOString() });
      return true;
    }

    if (method === 'GET' && pathname === '/api/site') {
      await catalogController.getSiteData(req, res);
      return true;
    }

    if (method === 'GET' && pathname === '/api/site-bundle.js') {
      const catalogRepo = require('../repositories/catalog.repository');
      const bundle = await catalogRepo.getSiteBundle();
      res.writeHead(200, {
        'Content-Type': 'application/javascript; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      res.end(`window.__SITE_BUNDLE__ = ${JSON.stringify(bundle)};`);
      return true;
    }

    if (method === 'GET' && pathname === '/api/portfolio') {
      await catalogController.getPortfolio(req, res);
      return true;
    }

    if (method === 'POST' && pathname === '/api/quotes/photo') {
      await quotesController.uploadQuotePhoto(req, res);
      return true;
    }

    if (method === 'POST' && pathname === '/api/quotes') {
      await quotesController.createQuote(req, res);
      return true;
    }

    if (method === 'GET' && pathname === '/api/quotes') {
      await quotesController.listQuotes(req, res);
      return true;
    }

    // --- Rutas Privadas /admin ---
    if (method === 'POST' && pathname === '/api/admin/login') {
      await adminController.login(req, res);
      return true;
    }

    if (method === 'POST' && pathname === '/api/admin/logout') {
      await adminController.logout(req, res);
      return true;
    }

    if (method === 'GET' && pathname === '/api/admin/me') {
      await adminController.sessionStatus(req, res);
      return true;
    }

    if (method === 'POST' && pathname === '/api/admin/password') {
      await adminController.updatePassword(req, res);
      return true;
    }

    if (method === 'GET' && pathname === '/api/admin/quotes') {
      await adminController.getQuotes(req, res);
      return true;
    }

    const quoteMatch = pathname.match(/^\/api\/admin\/quotes\/([A-Za-z0-9-]+)$/);
    if (quoteMatch) {
      const id = quoteMatch[1];
      if (method === 'PATCH') {
        await adminController.toggleQuoteAttended(req, res, id);
        return true;
      }
      if (method === 'DELETE') {
        await adminController.removeQuote(req, res, id);
        return true;
      }
    }

    if (method === 'POST' && pathname === '/api/admin/portfolio') {
      await adminController.createPortfolioProject(req, res);
      return true;
    }

    const portMatch = pathname.match(/^\/api\/admin\/portfolio\/([A-Za-z0-9-]+)$/);
    if (portMatch) {
      const id = portMatch[1];
      if (method === 'PUT') {
        await adminController.editPortfolioProject(req, res, id);
        return true;
      }
      if (method === 'DELETE') {
        await adminController.removePortfolioProject(req, res, id);
        return true;
      }
    }

    if (method === 'PUT' && pathname === '/api/admin/company') {
      await adminController.saveCompanySettings(req, res);
      return true;
    }

    if (method === 'POST' && pathname === '/api/admin/regenerate-pdf') {
      await adminController.rebuildPdfNow(req, res);
      return true;
    }

    sendJson(res, 404, { ok: false, error: 'Ruta API no encontrada' });
    return true;
  } catch (err) {
    const code = err.statusCode || 500;
    sendJson(res, code, { ok: false, error: err.message || 'Error interno del servidor' });
    return true;
  }
}

module.exports = { handleApiRequest };
