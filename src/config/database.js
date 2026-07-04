/**
 * Configuración de la conexión a PostgreSQL
 * Utiliza pg.Pool para manejar un pool de conexiones reutilizables.
 */
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// Registrar evento de conexión exitosa (útil para depuración)
pool.on('connect', () => {
  console.log('📦 Conectado al pool de PostgreSQL');
});

// Registrar errores inesperados en clientes inactivos del pool
pool.on('error', (err) => {
  console.error('❌ Error inesperado en cliente del pool de PostgreSQL:', err);
  process.exit(-1);
});

module.exports = pool;
