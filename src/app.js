/**
 * Arte Creativo — Aplicación Principal (Servidor Web + API REST + Panel /admin)
 * Punto de entrada: node src/app.js
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const env = require('./config/env');
const { handleApiRequest } = require('./routes/api.routes');
const { ensureAuthConfig } = require('./services/auth.service');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.pdf': 'application/pdf',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.ico': 'image/x-icon',
};

function getLocalIPv4() {
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        return net.address;
      }
    }
  }
  return null;
}

function sendFileStream(req, res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  const cacheControl = ['.html', '.pdf', '.xml', '.txt'].includes(ext) ? 'no-cache' : 'public, max-age=3600';

  const headers = {
    'Content-Type': contentType,
    'Cache-Control': cacheControl,
    'X-Content-Type-Options': 'nosniff',
  };

  if (ext === '.pdf' && (req.url || '').includes('download=1')) {
    headers['Content-Disposition'] = 'attachment; filename="Catalogo-Arte-Creativo-Bolivia.pdf"';
  }

  res.writeHead(200, headers);
  if (req.method === 'HEAD') {
    res.end();
    return;
  }

  const stream = fs.createReadStream(filePath);
  stream.on('error', () => {
    if (!res.headersSent) res.writeHead(500);
    res.end();
  });
  stream.pipe(res);
}

function serveQuoteAttachment(req, res, pathname) {
  const match = pathname.match(/^\/uploads\/(cot-[a-f0-9]{24}\.(?:webp|jpg|png))$/);
  if (!match) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Archivo no encontrado');
    return;
  }

  const fullPath = path.join(env.UPLOADS_DIR, match[1]);
  fs.stat(fullPath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Archivo no encontrado');
      return;
    }
    sendFileStream(req, res, fullPath);
  });
}

function serveStaticFile(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Método no permitido');
    return;
  }

  const reqPath = (req.url || '/').split('?')[0];

  if (reqPath.startsWith('/uploads/')) {
    serveQuoteAttachment(req, res, reqPath);
    return;
  }

  let decodedPath = '';
  try {
    decodedPath = decodeURIComponent(reqPath);
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Ruta inválida');
    return;
  }

  const relPath = decodedPath.replace(/^\/+/, '') || 'index.html';
  const resolvedPath = path.resolve(env.PUBLIC_DIR, relPath);

  const publicPrefix = env.PUBLIC_DIR + path.sep;
  if (resolvedPath !== env.PUBLIC_DIR && !resolvedPath.startsWith(publicPrefix)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Acceso denegado');
    return;
  }

  fs.stat(resolvedPath, (err, stats) => {
    if (!err && stats.isDirectory()) {
      // Redirigir /admin -> /admin/ y /catalogo -> /catalogo/ para rutas relativas limpias
      if (!reqPath.endsWith('/')) {
        res.writeHead(302, { Location: `${reqPath}/` });
        res.end();
        return;
      }
      const indexFile = path.join(resolvedPath, 'index.html');
      fs.stat(indexFile, (errIdx, idxStats) => {
        if (errIdx || !idxStats.isFile()) {
          res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end('<h1>404 - Recurso no encontrado</h1>');
          return;
        }
        sendFileStream(req, res, indexFile);
      });
      return;
    }

    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end('<h1>404 - Recurso no encontrado</h1>');
      return;
    }

    sendFileStream(req, res, resolvedPath);
  });
}

function createAppServer(portRefObj = { port: env.PORT }) {
  return http.createServer((req, res) => {
    req.appPort = portRefObj.port;
    const pathname = (req.url || '/').split('?')[0];
    if (pathname === '/api' || pathname.startsWith('/api/')) {
      handleApiRequest(req, res);
      return;
    }
    serveStaticFile(req, res);
  });
}

async function startServer(preferredPort = env.PORT) {
  await ensureAuthConfig();
  return new Promise((resolve, reject) => {
    const portRef = { port: preferredPort };
    const server = createAppServer(portRef);

    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE' && portRef.port < preferredPort + 20) {
        portRef.port += 1;
        server.listen(portRef.port, env.HOST);
      } else {
        reject(err);
      }
    });

    server.on('listening', () => {
      resolve({ server, port: portRef.port, localIp: getLocalIPv4() });
    });

    server.listen(portRef.port, env.HOST);
  });
}

module.exports = { createAppServer, startServer, getLocalIPv4 };

if (require.main === module) {
  startServer(env.PORT)
    .then(({ port, localIp }) => {
      console.log('');
      console.log('==============================================================');
      console.log('   ARTE CREATIVO — SERVIDOR WEB, CATÁLOGO Y PANEL /ADMIN');
      console.log('==============================================================');
      console.log(`   Página Web:     http://localhost:${port}`);
      console.log(`   Panel Admin:    http://localhost:${port}/admin`);
      console.log(`   Catálogo PDF:   http://localhost:${port}/catalogo`);
      if (localIp) {
        console.log(`   En tu Wi-Fi:    http://${localIp}:${port}`);
      }
      console.log('');
      console.log('   Para apagar el servidor, cierra esta ventana o presiona Ctrl+C');
      console.log('==============================================================');
      console.log('');
    })
    .catch((err) => {
      console.error('Error al iniciar el servidor:', err.message);
      process.exit(1);
    });
}
