/**
 * Repositorio del Catálogo (Empresa, Portafolio, Servicios y Materiales).
 * Soporta lectura y escritura atómica sobre /data/*.json.
 */
const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');
const env = require('../config/env');

async function readJsonFile(filename) {
  const filePath = path.join(env.DATA_DIR, filename);
  const raw = await fs.readFile(filePath, 'utf-8');
  return JSON.parse(raw);
}

async function writeJsonFile(filename, data) {
  const filePath = path.join(env.DATA_DIR, filename);
  const tmpPath = `${filePath}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
  await fs.rename(tmpPath, filePath);
}

async function getCompany() {
  return readJsonFile('company.json');
}

async function updateCompany(updates) {
  const current = await getCompany();

  if (updates.schedule !== undefined) current.schedule = String(updates.schedule).trim();
  if (updates.city !== undefined) current.city = String(updates.city).trim();
  if (updates.slogan !== undefined) current.slogan = String(updates.slogan).trim();

  if (updates.whatsapp && typeof updates.whatsapp === 'object') {
    current.whatsapp = {
      ...current.whatsapp,
      ...updates.whatsapp,
    };
  }

  if (updates.location && typeof updates.location === 'object') {
    current.location = {
      ...current.location,
      ...updates.location,
    };
  }

  if (Array.isArray(updates.clients)) {
    const prevByName = new Map(
      (current.clients || []).map((c) => [String(c.name || '').trim().toLowerCase(), c])
    );
    current.clients = updates.clients
      .filter((c) => c && String(c.name || '').trim())
      .map((c) => {
        const cleanName = String(c.name).trim().slice(0, 60);
        const existing = prevByName.get(cleanName.toLowerCase()) || {};
        return {
          name: cleanName,
          sector: String(c.sector || existing.sector || '').trim().slice(0, 60),
          logo: c.logo !== undefined ? String(c.logo).trim() : (existing.logo || ''),
          logoFallback: c.logoFallback !== undefined ? String(c.logoFallback).trim() : (existing.logoFallback || ''),
          theme: c.theme !== undefined ? String(c.theme).trim() : (existing.theme || 'light'),
        };
      });
  }

  if (Array.isArray(updates.socials)) {
    current.socials = updates.socials;
  }

  if (updates.chatbot && typeof updates.chatbot === 'object') {
    current.chatbot = {
      ...current.chatbot,
      enabled: Boolean(updates.chatbot.enabled),
      embedScriptUrl: String(updates.chatbot.embedScriptUrl || '').trim(),
      webhookUrl: String(updates.chatbot.webhookUrl || '').trim(),
    };
  }

  await writeJsonFile('company.json', current);
  return current;
}

async function getPortfolio(category = 'all') {
  const data = await readJsonFile('portfolio.json');
  if (!category || category === 'all') {
    return data;
  }
  return {
    categories: data.categories,
    items: (data.items || []).filter((item) => item.category === category),
  };
}

async function addPortfolioItem(payload) {
  const data = await readJsonFile('portfolio.json');
  const categoryObj = (data.categories || []).find((c) => c.id === payload.category);
  const badge = payload.badge || (categoryObj ? categoryObj.label : 'Proyecto');

  const id = `trabajo-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`;
  const newItem = {
    id,
    category: String(payload.category || 'stands'),
    badge: String(badge).slice(0, 50),
    meta: String(payload.meta || badge).slice(0, 90),
    title: String(payload.title || 'Nuevo Trabajo').trim().slice(0, 140),
    description: String(payload.description || '').trim().slice(0, 500),
    image: String(payload.image),
    imageFallback: String(payload.imageFallback || payload.image),
    alt: String(payload.alt || payload.title || 'Trabajo realizado por Arte Creativo').slice(0, 220),
    imagePosition: String(payload.imagePosition || 'center'),
    specs: {
      material: String(payload.specs?.material || 'Impresión gran formato').slice(0, 110),
      scope: String(payload.specs?.scope || 'A medida').slice(0, 110),
      detail: String(payload.specs?.detail || 'Acabado profesional').slice(0, 110),
    },
    quoteKey: String(payload.quoteKey || 'toldo'),
  };

  data.items = [newItem, ...(data.items || [])];
  await writeJsonFile('portfolio.json', data);
  return newItem;
}

async function updatePortfolioItem(id, payload) {
  const data = await readJsonFile('portfolio.json');
  const idx = (data.items || []).findIndex((item) => item.id === id);
  if (idx === -1) {
    const err = new Error('Proyecto no encontrado');
    err.statusCode = 404;
    throw err;
  }

  const prev = data.items[idx];
  const category = payload.category || prev.category;
  const categoryObj = (data.categories || []).find((c) => c.id === category);

  const updated = {
    ...prev,
    category,
    badge: payload.badge || (categoryObj ? categoryObj.label : prev.badge),
    meta: payload.meta !== undefined ? String(payload.meta).slice(0, 90) : prev.meta,
    title: payload.title !== undefined ? String(payload.title).trim().slice(0, 140) : prev.title,
    description: payload.description !== undefined ? String(payload.description).trim().slice(0, 500) : prev.description,
    image: payload.image || prev.image,
    imageFallback: payload.image ? payload.image : prev.imageFallback,
    imagePosition: payload.imagePosition || prev.imagePosition,
    quoteKey: payload.quoteKey || prev.quoteKey,
    specs: {
      material: payload.specs?.material !== undefined ? String(payload.specs.material).slice(0, 110) : prev.specs?.material,
      scope: payload.specs?.scope !== undefined ? String(payload.specs.scope).slice(0, 110) : prev.specs?.scope,
      detail: payload.specs?.detail !== undefined ? String(payload.specs.detail).slice(0, 110) : prev.specs?.detail,
    },
  };

  data.items[idx] = updated;
  await writeJsonFile('portfolio.json', data);
  return updated;
}

async function deletePortfolioItem(id) {
  const data = await readJsonFile('portfolio.json');
  const before = (data.items || []).length;
  data.items = (data.items || []).filter((item) => item.id !== id);
  if (data.items.length === before) {
    const err = new Error('Proyecto no encontrado');
    err.statusCode = 404;
    throw err;
  }
  await writeJsonFile('portfolio.json', data);
  return true;
}

async function getServicesAndMaterials() {
  return readJsonFile('services-materials.json');
}

async function getSiteBundle() {
  const [company, portfolio, catalog] = await Promise.all([
    getCompany(),
    getPortfolio('all'),
    getServicesAndMaterials(),
  ]);

  return { company, portfolio, catalog };
}

module.exports = {
  getCompany,
  updateCompany,
  getPortfolio,
  addPortfolioItem,
  updatePortfolioItem,
  deletePortfolioItem,
  getServicesAndMaterials,
  getSiteBundle,
};
