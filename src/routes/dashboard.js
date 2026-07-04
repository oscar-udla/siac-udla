/**
 * Rutas del Dashboard (HU-04)
 * Endpoints que proveen datos agregados y KPIs para el panel
 * de control de aseguramiento de la calidad.
 */

const { Router } = require('express');
const pool = require('../config/database');

const router = Router();

// ─────────────────────────────────────────────────────────────────────
// GET /api/dashboard/kpis
// Indicadores clave: total de planes, conteo por estado y % cerrados
// ─────────────────────────────────────────────────────────────────────
router.get('/kpis', async (req, res, next) => {
  try {
    // Contar planes por cada estado posible
    const { rows } = await pool.query(`
      SELECT
        COUNT(*)::int AS total_planes,
        COUNT(*) FILTER (WHERE estado = 'Abierta')::int AS abiertas,
        COUNT(*) FILTER (WHERE estado = 'En Proceso')::int AS en_proceso,
        COUNT(*) FILTER (WHERE estado = 'Cerrada')::int AS cerradas
      FROM planes_mejora
    `);

    const stats = rows[0];
    // Calcular porcentaje de planes cerrados (evitar división por cero)
    const porcentaje_cerrados = stats.total_planes > 0
      ? Math.round((stats.cerradas / stats.total_planes) * 100)
      : 0;

    res.json({
      ...stats,
      porcentaje_cerrados,
    });
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────────────
// GET /api/dashboard/planes-atrasados
// Planes cuya fecha límite ya pasó y aún no están cerrados
// ─────────────────────────────────────────────────────────────────────
router.get('/planes-atrasados', async (req, res, next) => {
  try {
    const { rows } = await pool.query(`
      SELECT
        p.id,
        p.titulo,
        p.fecha_limite,
        p.estado,
        u.nombre AS responsable_nombre,
        (CURRENT_DATE - p.fecha_limite) AS dias_atraso
      FROM planes_mejora p
      LEFT JOIN usuarios u ON p.responsable_id = u.id
      WHERE p.fecha_limite < CURRENT_DATE
        AND p.estado != 'Cerrada'
      ORDER BY p.fecha_limite ASC
    `);

    res.json({
      total_atrasados: rows.length,
      planes: rows,
    });
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────────────
// GET /api/dashboard/progresion-academica
// Estadísticas de estudiantes: distribución por carrera, estado
// académico y tasas de persistencia en primer año.
// ─────────────────────────────────────────────────────────────────────
router.get('/progresion-academica', async (req, res, next) => {
  try {
    // Total de estudiantes por carrera
    const porCarrera = await pool.query(`
      SELECT carrera, COUNT(*)::int AS total
      FROM estudiantes
      GROUP BY carrera
      ORDER BY carrera
    `);

    // Distribución por estado académico
    const porEstado = await pool.query(`
      SELECT estado_academico, COUNT(*)::int AS total
      FROM estudiantes
      GROUP BY estado_academico
      ORDER BY total DESC
    `);

    // Tasa de persistencia de primer año, agrupada por carrera y cohorte
    const persistencia = await pool.query(`
      SELECT
        carrera,
        anio_ingreso,
        COUNT(*)::int AS total_cohorte,
        COUNT(*) FILTER (WHERE persistencia_primer_anio = true)::int AS persisten,
        ROUND(
          (COUNT(*) FILTER (WHERE persistencia_primer_anio = true)::numeric / COUNT(*)) * 100, 1
        ) AS tasa_persistencia
      FROM estudiantes
      GROUP BY carrera, anio_ingreso
      ORDER BY carrera, anio_ingreso DESC
    `);

    // Resumen general de persistencia
    const resumenPersistencia = await pool.query(`
      SELECT
        COUNT(*)::int AS total_estudiantes,
        COUNT(*) FILTER (WHERE persistencia_primer_anio = true)::int AS con_persistencia,
        ROUND(
          (COUNT(*) FILTER (WHERE persistencia_primer_anio = true)::numeric / COUNT(*)) * 100, 1
        ) AS tasa_global_persistencia
      FROM estudiantes
    `);

    res.json({
      por_carrera: porCarrera.rows,
      por_estado_academico: porEstado.rows,
      persistencia_por_cohorte: persistencia.rows,
      resumen_persistencia: resumenPersistencia.rows[0],
    });
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────────────
// GET /api/dashboard/evidencias-stats
// Conteo de evidencias agrupadas por criterio CNA
// ─────────────────────────────────────────────────────────────────────
router.get('/evidencias-stats', async (req, res, next) => {
  try {
    const { rows } = await pool.query(`
      SELECT
        criterio_cna,
        COUNT(*)::int AS total_evidencias
      FROM evidencias
      WHERE criterio_cna IS NOT NULL
      GROUP BY criterio_cna
      ORDER BY total_evidencias DESC
    `);

    // Total general de evidencias
    const totalResult = await pool.query(
      'SELECT COUNT(*)::int AS total FROM evidencias'
    );

    res.json({
      total_evidencias: totalResult.rows[0].total,
      por_criterio: rows,
    });
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────────────
// GET /api/dashboard/resumen
// Resumen combinado: KPIs de planes + evidencias + progresión académica
// Ideal para cargar todo el dashboard en una sola petición
// ─────────────────────────────────────────────────────────────────────
router.get('/resumen', async (req, res, next) => {
  try {
    // KPIs de planes de mejora
    const planesKpi = await pool.query(`
      SELECT
        COUNT(*)::int AS total_planes,
        COUNT(*) FILTER (WHERE estado = 'Abierta')::int AS abiertas,
        COUNT(*) FILTER (WHERE estado = 'En Proceso')::int AS en_proceso,
        COUNT(*) FILTER (WHERE estado = 'Cerrada')::int AS cerradas
      FROM planes_mejora
    `);

    // Planes atrasados
    const atrasados = await pool.query(`
      SELECT COUNT(*)::int AS total_atrasados
      FROM planes_mejora
      WHERE fecha_limite < CURRENT_DATE AND estado != 'Cerrada'
    `);

    // Total de acciones correctivas por estado
    const accionesKpi = await pool.query(`
      SELECT
        COUNT(*)::int AS total_acciones,
        COUNT(*) FILTER (WHERE estado = 'Abierta')::int AS abiertas,
        COUNT(*) FILTER (WHERE estado = 'En Proceso')::int AS en_proceso,
        COUNT(*) FILTER (WHERE estado = 'Cerrada')::int AS cerradas
      FROM acciones_correctivas
    `);

    // Evidencias
    const evidenciasTotal = await pool.query(
      'SELECT COUNT(*)::int AS total FROM evidencias'
    );

    // Estudiantes — resumen de persistencia
    const estudiantesResumen = await pool.query(`
      SELECT
        COUNT(*)::int AS total_estudiantes,
        COUNT(*) FILTER (WHERE persistencia_primer_anio = true)::int AS con_persistencia,
        ROUND(
          (COUNT(*) FILTER (WHERE persistencia_primer_anio = true)::numeric / NULLIF(COUNT(*), 0)) * 100, 1
        ) AS tasa_global_persistencia
      FROM estudiantes
    `);

    const kpiPlanes = planesKpi.rows[0];
    const porcentaje_cerrados = kpiPlanes.total_planes > 0
      ? Math.round((kpiPlanes.cerradas / kpiPlanes.total_planes) * 100)
      : 0;

    res.json({
      planes: {
        ...kpiPlanes,
        porcentaje_cerrados,
        atrasados: atrasados.rows[0].total_atrasados,
      },
      acciones: accionesKpi.rows[0],
      evidencias: {
        total: evidenciasTotal.rows[0].total,
      },
      estudiantes: estudiantesResumen.rows[0],
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
