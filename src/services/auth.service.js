/**
 * Servicio de Autenticación y Sesiones Firmadas para el Panel /admin.
 * Utiliza scrypt + HMAC-SHA256 nativo de Node.js (sin dependencias externas).
 */
const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');
const env = require('../config/env');

const AUTH_FILE = path.join(env.STORAGE_DIR, 'admin-auth.json');
const COOKIE_NAME = 'ac_admin_session';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 días

// Control básico anti fuerza bruta en memoria
const loginAttempts = new Map();
const MAX_ATTEMPTS = 8;
const WINDOW_MS = 10 * 60 * 1000;

function hashPassword(password, saltHex) {
  const salt = Buffer.from(saltHex, 'hex');
  return crypto.scryptSync(String(password), salt, 64).toString('hex');
}

async function ensureAuthConfig() {
  try {
    const raw = await fs.readFile(AUTH_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    if (parsed.salt && parsed.passwordHash && parsed.hmacSecret) {
      return parsed;
    }
  } catch {
    // Se inicializa a continuación
  }

  await fs.mkdir(env.STORAGE_DIR, { recursive: true });
  const salt = crypto.randomBytes(16).toString('hex');
  const hmacSecret = crypto.randomBytes(32).toString('hex');
  const passwordHash = hashPassword(env.DEFAULT_ADMIN_PASSWORD, salt);

  const config = {
    salt,
    passwordHash,
    hmacSecret,
    updatedAt: new Date().toISOString(),
  };

  await fs.writeFile(AUTH_FILE, JSON.stringify(config, null, 2), 'utf-8');
  return config;
}

function checkRateLimit(ip) {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now - entry.firstAt > WINDOW_MS) {
    loginAttempts.set(ip, { count: 0, firstAt: now });
    return true;
  }
  return entry.count < MAX_ATTEMPTS;
}

function recordFailedAttempt(ip) {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now - entry.firstAt > WINDOW_MS) {
    loginAttempts.set(ip, { count: 1, firstAt: now });
  } else {
    entry.count += 1;
  }
}

function clearAttempts(ip) {
  loginAttempts.delete(ip);
}

async function verifyPassword(candidatePassword) {
  const cfg = await ensureAuthConfig();
  const candidateHash = Buffer.from(hashPassword(candidatePassword, cfg.salt), 'hex');
  const storedHash = Buffer.from(cfg.passwordHash, 'hex');
  if (candidateHash.length !== storedHash.length) return false;
  return crypto.timingSafeEqual(candidateHash, storedHash);
}

async function createSessionToken() {
  const cfg = await ensureAuthConfig();
  const exp = Date.now() + SESSION_TTL_MS;
  const nonce = crypto.randomBytes(12).toString('hex');
  const payload = `admin.${exp}.${nonce}`;
  const sig = crypto.createHmac('sha256', cfg.hmacSecret).update(payload).digest('hex');
  return `${payload}.${sig}`;
}

async function verifySessionToken(token) {
  if (!token || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 4) return false;

  const [role, expStr, nonce, sigHex] = parts;
  if (role !== 'admin') return false;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || Date.now() > exp) return false;

  const cfg = await ensureAuthConfig();
  const payload = `${role}.${expStr}.${nonce}`;
  const expectedHex = crypto.createHmac('sha256', cfg.hmacSecret).update(payload).digest('hex');

  const sigBuf = Buffer.from(sigHex, 'hex');
  const expBuf = Buffer.from(expectedHex, 'hex');
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

function parseCookies(cookieHeader = '') {
  const out = {};
  cookieHeader.split(';').forEach((pair) => {
    const idx = pair.indexOf('=');
    if (idx > 0) {
      const k = pair.slice(0, idx).trim();
      const v = pair.slice(idx + 1).trim();
      out[k] = decodeURIComponent(v);
    }
  });
  return out;
}

async function isAuthenticatedRequest(req) {
  const cookies = parseCookies(req.headers.cookie || '');
  const token = cookies[COOKIE_NAME];
  return verifySessionToken(token);
}

async function changePassword(currentPassword, newPassword) {
  if (!newPassword || String(newPassword).trim().length < 6) {
    const err = new Error('La nueva contraseña debe tener al menos 6 caracteres');
    err.statusCode = 400;
    throw err;
  }
  const valid = await verifyPassword(currentPassword);
  if (!valid) {
    const err = new Error('La contraseña actual es incorrecta');
    err.statusCode = 401;
    throw err;
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const hmacSecret = crypto.randomBytes(32).toString('hex'); // Invalida sesiones viejas automáticamente
  const passwordHash = hashPassword(newPassword, salt);

  const cfg = {
    salt,
    passwordHash,
    hmacSecret,
    updatedAt: new Date().toISOString(),
  };
  await fs.writeFile(AUTH_FILE, JSON.stringify(configSanitize(cfg), null, 2), 'utf-8');
  return true;
}

function configSanitize(c) {
  return c;
}

function buildSessionCookie(token) {
  const maxAge = Math.floor(SESSION_TTL_MS / 1000);
  return `${COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; Path=/; Max-Age=${maxAge}; SameSite=Strict`;
}

function buildLogoutCookie() {
  return `${COOKIE_NAME}=; HttpOnly; Path=/; Max-Age=0; SameSite=Strict`;
}

module.exports = {
  ensureAuthConfig,
  checkRateLimit,
  recordFailedAttempt,
  clearAttempts,
  verifyPassword,
  createSessionToken,
  isAuthenticatedRequest,
  changePassword,
  buildSessionCookie,
  buildLogoutCookie,
};
