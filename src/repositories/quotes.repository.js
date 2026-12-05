/**
 * Repositorio de Cotizaciones (incluye foto opcional del local/boceto y estado de atención).
 */
const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');
const env = require('../config/env');

const QUOTES_FILE = path.join(env.STORAGE_DIR, 'quotes.json');
const MAX_STORED_QUOTES = 500;

async function readQuotes() {
  try {
    const raw = await fs.readFile(QUOTES_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeQuotes(list) {
  await fs.mkdir(env.STORAGE_DIR, { recursive: true });
  const tmpPath = `${QUOTES_FILE}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(list, null, 2), 'utf-8');
  await fs.rename(tmpPath, QUOTES_FILE);
}

async function createQuote(input) {
  const width = Number(input.width);
  const height = Number(input.height);

  if (!input.materialKey || !Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    const err = new Error('Datos de cotización inválidos');
    err.statusCode = 400;
    throw err;
  }

  const now = new Date();
  const shortId = crypto.randomBytes(3).toString('hex').toUpperCase();
  const datePart = now.toISOString().slice(0, 10).replace(/-/g, '');

  const record = {
    id: `COT-${datePart}-${shortId}`,
    materialKey: String(input.materialKey).slice(0, 40),
    materialName: String(input.materialName || input.materialKey).slice(0, 120),
    widthM: Number(width.toFixed(2)),
    heightM: Number(height.toFixed(2)),
    areaM2: Number((width * height).toFixed(2)),
    extras: Array.isArray(input.extras)
      ? input.extras.map((e) => String(e).slice(0, 50)).slice(0, 5)
      : [],
    customerNote: input.customerNote ? String(input.customerNote).trim().slice(0, 280) : '',
    photoUrl: input.photoUrl ? String(input.photoUrl) : null,
    attended: false,
    createdAt: now.toISOString(),
  };

  const existing = await readQuotes();
  existing.unshift(record);
  if (existing.length > MAX_STORED_QUOTES) {
    existing.length = MAX_STORED_QUOTES;
  }

  await writeQuotes(existing);
  return record;
}

async function listQuotes(limit = 200) {
  const all = await readQuotes();
  return all.slice(0, limit);
}

async function setQuoteAttended(id, attended) {
  const all = await readQuotes();
  const item = all.find((q) => q.id === id);
  if (!item) {
    const err = new Error('Cotización no encontrada');
    err.statusCode = 404;
    throw err;
  }
  item.attended = Boolean(attended);
  await writeQuotes(all);
  return item;
}

async function deleteQuote(id) {
  const all = await readQuotes();
  const idx = all.findIndex((q) => q.id === id);
  if (idx === -1) {
    const err = new Error('Cotización no encontrada');
    err.statusCode = 404;
    throw err;
  }
  const [removed] = all.splice(idx, 1);
  await writeQuotes(all);
  return removed;
}

module.exports = {
  createQuote,
  listQuotes,
  setQuoteAttended,
  deleteQuote,
};
