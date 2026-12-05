/**
 * Configuración centralizada de la aplicación Arte Creativo.
 */
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..', '..');

module.exports = {
  PORT: Number(process.env.PORT) || 8080,
  HOST: process.env.HOST || '0.0.0.0',
  NODE_ENV: process.env.NODE_ENV || 'development',

  ROOT_DIR,
  PUBLIC_DIR: path.join(ROOT_DIR, 'public'),
  DATA_DIR: path.join(ROOT_DIR, 'data'),
  STORAGE_DIR: path.join(ROOT_DIR, 'data', 'storage'),
  UPLOADS_DIR: path.join(ROOT_DIR, 'data', 'storage', 'uploads'),
  DOCS_DIR: path.join(ROOT_DIR, 'public', 'assets', 'docs'),

  // Contraseña inicial por defecto del panel /admin (se puede cambiar desde el propio panel)
  DEFAULT_ADMIN_PASSWORD: process.env.ADMIN_PASSWORD || 'ArteCreativo2026',

  // Origen de datos: hoy 'json'; listo para 'sqlite', 'postgres' o 'mysql'
  DATA_SOURCE: process.env.DATA_SOURCE || 'json',
  DATABASE_URL: process.env.DATABASE_URL || '',
};
