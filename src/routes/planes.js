/**
 * Rutas de Planes de Mejora (HU-02)
 * CRUD completo para planes de mejora y sus acciones correctivas.
 * Todas las consultas SQL son parametrizadas para prevenir inyección SQL.
 */

const { Router } = require('express');
const pool = require('../config/database');

const router = Router();

// ─────────────────────────────────────────────────────────────────────
// GET /api/planes
// Listar todos los planes de mejora con el nombre del responsable
// ─────────────────────────────────────────────────────────────────────
router.get('/', async (req, res, next) => {
  try {
    const { rows } = await pool.query(`
      SELECT
        p.id,
        p.titulo,
        p.descripcion,
        p.fecha_limite,
        p.responsable_id,
        u.nombre AS responsable_nombre,
        p.estado,
        p.created_at,
        p.updated_at
      FROM planes_mejora p
      LEFT JOIN usuarios u ON p.responsable_id = u.id
      ORDER BY p.created_at DESC
    `);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────────────
// GET /api/planes/:id
// Obtener un plan específico junto con sus acciones correctivas
// ─────────────────────────────────────────────────────────────────────
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    // Consultar el plan con datos del responsable
    const planResult = await pool.query(`
      SELECT
        p.id,
        p.titulo,
        p.descripcion,
        p.fecha_limite,
        p.responsable_id,
        u.nombre AS responsable_nombre,
        p.estado,
        p.created_at,
        p.updated_at
      FROM planes_mejora p
      LEFT JOIN usuarios u ON p.responsable_id = u.id
      WHERE p.id = $1
    `, [id]);

    if (planResult.rows.length === 0) {
      return res.status(404).json({ error: 'Plan de mejora no encontrado.' });
    }

    // Consultar las acciones correctivas del plan
    const accionesResult = await pool.query(`
      SELECT id, descripcion, estado, fecha_inicio, fecha_fin, created_at
      FROM acciones_correctivas
      WHERE plan_id = $1
      ORDER BY fecha_inicio ASC NULLS LAST
    `, [id]);

    res.json({
      ...planResult.rows[0],
      acciones: accionesResult.rows,
    });
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────────────
// POST /api/planes
// Crear un nuevo plan de mejora
// Campos requeridos: titulo, fecha_limite, responsable_id
// ─────────────────────────────────────────────────────────────────────
router.post('/', async (req, res, next) => {
  try {
    const { titulo, descripcion, fecha_limite, responsable_id, estado } = req.body;

    // Validar campos obligatorios
    if (!titulo || !fecha_limite || !responsable_id) {
      return res.status(400).json({
        error: 'Campos requeridos: titulo, fecha_limite, responsable_id.',
      });
    }

    const { rows } = await pool.query(`
      INSERT INTO planes_mejora (titulo, descripcion, fecha_limite, responsable_id, estado)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `, [titulo, descripcion || null, fecha_limite, responsable_id, estado || 'Abierta']);

    res.status(201).json(rows[0]);
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────────────
// PUT /api/planes/:id
// Actualizar un plan de mejora existente (todos los campos editables)
// ─────────────────────────────────────────────────────────────────────
router.put('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { titulo, descripcion, fecha_limite, responsable_id, estado } = req.body;

    const { rows } = await pool.query(`
      UPDATE planes_mejora
      SET titulo = COALESCE($1, titulo),
          descripcion = COALESCE($2, descripcion),
          fecha_limite = COALESCE($3, fecha_limite),
          responsable_id = COALESCE($4, responsable_id),
          estado = COALESCE($5, estado),
          updated_at = NOW()
      WHERE id = $6
      RETURNING *
    `, [titulo, descripcion, fecha_limite, responsable_id, estado, id]);

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Plan de mejora no encontrado.' });
    }

    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────────────
// PATCH /api/planes/:id/estado
// Cambiar únicamente el estado de un plan de mejora
// ─────────────────────────────────────────────────────────────────────
router.patch('/:id/estado', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { estado } = req.body;

    // Validar que el estado sea uno de los permitidos
    const estadosValidos = ['Abierta', 'En Proceso', 'Cerrada'];
    if (!estado || !estadosValidos.includes(estado)) {
      return res.status(400).json({
        error: `Estado inválido. Valores permitidos: ${estadosValidos.join(', ')}`,
      });
    }

    const { rows } = await pool.query(`
      UPDATE planes_mejora
      SET estado = $1, updated_at = NOW()
      WHERE id = $2
      RETURNING *
    `, [estado, id]);

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Plan de mejora no encontrado.' });
    }

    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────────────
// POST /api/planes/:id/acciones
// Agregar una acción correctiva a un plan de mejora
// ─────────────────────────────────────────────────────────────────────
router.post('/:id/acciones', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { descripcion, estado, fecha_inicio, fecha_fin } = req.body;

    if (!descripcion) {
      return res.status(400).json({
        error: 'Campo requerido: descripcion.',
      });
    }

    // Verificar que el plan existe
    const planExists = await pool.query(
      'SELECT id FROM planes_mejora WHERE id = $1', [id]
    );
    if (planExists.rows.length === 0) {
      return res.status(404).json({ error: 'Plan de mejora no encontrado.' });
    }

    const { rows } = await pool.query(`
      INSERT INTO acciones_correctivas (plan_id, descripcion, estado, fecha_inicio, fecha_fin)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `, [id, descripcion, estado || 'Abierta', fecha_inicio || null, fecha_fin || null]);

    res.status(201).json(rows[0]);
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────────────
// PATCH /api/planes/acciones/:id/estado
// Cambiar el estado de una acción correctiva individual
// ─────────────────────────────────────────────────────────────────────
router.patch('/acciones/:id/estado', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { estado } = req.body;

    const estadosValidos = ['Abierta', 'En Proceso', 'Cerrada'];
    if (!estado || !estadosValidos.includes(estado)) {
      return res.status(400).json({
        error: `Estado inválido. Valores permitidos: ${estadosValidos.join(', ')}`,
      });
    }

    const { rows } = await pool.query(`
      UPDATE acciones_correctivas
      SET estado = $1
      WHERE id = $2
      RETURNING *
    `, [estado, id]);

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Acción correctiva no encontrada.' });
    }

    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────────────
// DELETE /api/planes/:id
// Eliminar un plan de mejora (las acciones se eliminan por CASCADE)
// ─────────────────────────────────────────────────────────────────────
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const { rows } = await pool.query(
      'DELETE FROM planes_mejora WHERE id = $1 RETURNING *', [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Plan de mejora no encontrado.' });
    }

    res.json({ mensaje: 'Plan de mejora eliminado exitosamente.', plan: rows[0] });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
