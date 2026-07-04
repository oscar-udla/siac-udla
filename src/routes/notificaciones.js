/**
 * Rutas de Notificaciones
 * Sistema de notificaciones simuladas.
 * No se envían correos reales; se registra en BD y se imprime en consola.
 */

const { Router } = require('express');
const pool = require('../config/database');

const router = Router();

// ─────────────────────────────────────────────────────────────────────
// GET /api/notificaciones
// Listar todas las notificaciones con datos del destinatario
// ─────────────────────────────────────────────────────────────────────
router.get('/', async (req, res, next) => {
  try {
    const { rows } = await pool.query(`
      SELECT
        n.id,
        n.usuario_id,
        u.nombre AS usuario_nombre,
        u.email AS usuario_email,
        n.tipo,
        n.asunto,
        n.mensaje,
        n.estado_envio,
        n.enviado_at
      FROM notificaciones n
      LEFT JOIN usuarios u ON n.usuario_id = u.id
      ORDER BY n.enviado_at DESC
    `);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────────────
// POST /api/notificaciones
// Crear una notificación simulada.
// Registra en la BD e imprime en consola la simulación del envío.
// Campos requeridos: usuario_id, asunto
// ─────────────────────────────────────────────────────────────────────
router.post('/', async (req, res, next) => {
  try {
    const { usuario_id, asunto, mensaje, tipo } = req.body;

    // Validar campos obligatorios
    if (!usuario_id || !asunto) {
      return res.status(400).json({
        error: 'Campos requeridos: usuario_id, asunto.',
      });
    }

    // Obtener email del destinatario para la simulación en consola
    const usuarioResult = await pool.query(
      'SELECT nombre, email FROM usuarios WHERE id = $1',
      [usuario_id]
    );

    if (usuarioResult.rows.length === 0) {
      return res.status(404).json({ error: 'Usuario destinatario no encontrado.' });
    }

    const destinatario = usuarioResult.rows[0];

    // Registrar la notificación en la base de datos
    const { rows } = await pool.query(`
      INSERT INTO notificaciones (usuario_id, tipo, asunto, mensaje, estado_envio)
      VALUES ($1, $2, $3, $4, 'simulado')
      RETURNING *
    `, [usuario_id, tipo || 'correo', asunto, mensaje || null]);

    // Simular el envío imprimiendo en consola
    console.log('══════════════════════════════════════════════════════');
    console.log('[SIMULACIÓN CORREO]');
    console.log(`  Para:    ${destinatario.nombre} <${destinatario.email}>`);
    console.log(`  Asunto:  ${asunto}`);
    console.log(`  Mensaje: ${mensaje || '(sin cuerpo)'}`);
    console.log('══════════════════════════════════════════════════════');

    res.status(201).json({
      notificacion: rows[0],
      simulacion: {
        destinatario: destinatario.email,
        estado: 'simulado — ver consola del servidor',
      },
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
