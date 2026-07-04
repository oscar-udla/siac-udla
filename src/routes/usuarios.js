/**
 * Rutas de Usuarios
 * Endpoints simples de solo lectura para consultar usuarios del sistema.
 */

const { Router } = require('express');
const pool = require('../config/database');

const router = Router();

// ─────────────────────────────────────────────────────────────────────
// GET /api/usuarios
// Listar todos los usuarios del sistema
// ─────────────────────────────────────────────────────────────────────
router.get('/', async (req, res, next) => {
  try {
    const { rows } = await pool.query(`
      SELECT id, nombre, email, rol, created_at
      FROM usuarios
      ORDER BY id ASC
    `);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────────────
// GET /api/usuarios/:id
// Obtener un usuario específico por su ID
// ─────────────────────────────────────────────────────────────────────
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const { rows } = await pool.query(
      'SELECT id, nombre, email, rol, created_at FROM usuarios WHERE id = $1',
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Usuario no encontrado.' });
    }

    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
