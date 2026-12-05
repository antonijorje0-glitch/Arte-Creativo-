/**
 * ============================================================================
 * PLANTILLA DE CONEXIÓN A BASE DE DATOS (LISTA PARA ESCALAR EN EL FUTURO)
 * ============================================================================
 * Actualmente el proyecto funciona sin instalar motores externos usando archivos
 * JSON en /data (a través de los repositorios en src/repositories/).
 *
 * Cuando tu empresa requiera una base de datos real (panel administrativo,
 * cuentas de clientes, inventario o miles de cotizaciones):
 *
 * 1. Elige tu motor:
 *    • SQLite (local en un archivo, ideal para empezar): npm install better-sqlite3
 *    • PostgreSQL (recomendado en la nube / Supabase / Neon): npm install pg
 *    • MySQL / MariaDB: npm install mysql2
 *
 * 2. Esquema SQL inicial sugerido:
 *
 *    CREATE TABLE IF NOT EXISTS portfolio_items (
 *      id VARCHAR(64) PRIMARY KEY,
 *      category VARCHAR(40) NOT NULL,
 *      badge VARCHAR(60) NOT NULL,
 *      meta VARCHAR(100),
 *      title VARCHAR(160) NOT NULL,
 *      description TEXT NOT NULL,
 *      image VARCHAR(255) NOT NULL,
 *      alt VARCHAR(255),
 *      image_position VARCHAR(30) DEFAULT 'center',
 *      spec_material VARCHAR(120),
 *      spec_scope VARCHAR(120),
 *      spec_detail VARCHAR(120),
 *      quote_key VARCHAR(40) DEFAULT 'toldo',
 *      active BOOLEAN DEFAULT TRUE,
 *      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
 *    );
 *
 *    CREATE TABLE IF NOT EXISTS quote_requests (
 *      id VARCHAR(40) PRIMARY KEY,
 *      material_key VARCHAR(40) NOT NULL,
 *      material_name VARCHAR(120) NOT NULL,
 *      width_m DECIMAL(6,2) NOT NULL,
 *      height_m DECIMAL(6,2) NOT NULL,
 *      area_m2 DECIMAL(8,2) NOT NULL,
 *      extras TEXT,
 *      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
 *    );
 *
 * 3. Conecta este módulo únicamente dentro de:
 *    • src/repositories/catalog.repository.js
 *    • src/repositories/quotes.repository.js
 *    ¡No tendrás que modificar ni el frontend (public/) ni los controladores!
 * ============================================================================
 */

const env = require('../config/env');

async function getDatabaseConnection() {
  if (env.DATA_SOURCE === 'json') {
    return null; // Modo ligero actual basado en archivos JSON
  }

  // Ejemplo listo para PostgreSQL:
  // const { Pool } = require('pg');
  // return new Pool({ connectionString: env.DATABASE_URL });

  throw new Error(`Motor DATA_SOURCE="${env.DATA_SOURCE}" aún no configurado en connection.template.js`);
}

module.exports = { getDatabaseConnection };
