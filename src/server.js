/**
 * SIAC-ESTP — Servidor principal Express
 * Sistema Interno de Aseguramiento de la Calidad
 * para Educación Superior Técnico Profesional.
 *
 * Punto de entrada de la aplicación: carga variables de entorno,
 * configura middlewares y monta las rutas de la API.
 */

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');
const cookieParser = require('cookie-parser');

// Importar middleware de autenticación
const { requireAuth } = require('./middleware/auth');

// Importar rutas de la API
const authRoutes = require('./routes/auth');
const planesRoutes = require('./routes/planes');
const evidenciasRoutes = require('./routes/evidencias');
const dashboardRoutes = require('./routes/dashboard');
const notificacionesRoutes = require('./routes/notificaciones');
const usuariosRoutes = require('./routes/usuarios');

const app = express();
const PORT = process.env.PORT || 3000;

// ─── Middlewares globales ────────────────────────────────────────────
app.use(cors());                                  // Permitir peticiones cross-origin
app.use(express.json());                          // Parsear cuerpos JSON
app.use(express.urlencoded({ extended: true }));  // Parsear formularios URL-encoded
app.use(cookieParser());                          // Parsear cookies (para JWT)
app.use(express.static(path.join(__dirname, '..', 'public'))); // Archivos estáticos

// ─── Rutas públicas (sin autenticación) ─────────────────────────────
app.use('/api/auth', authRoutes);

// ─── Montaje de rutas de la API (protegidas) ────────────────────────
app.use('/api/planes', requireAuth, planesRoutes);
app.use('/api/evidencias', requireAuth, evidenciasRoutes);
app.use('/api/dashboard', requireAuth, dashboardRoutes);
app.use('/api/notificaciones', requireAuth, notificacionesRoutes);
app.use('/api/usuarios', requireAuth, usuariosRoutes);

// ─── Ruta raíz de salud ─────────────────────────────────────────────
app.get('/api', (req, res) => {
  res.json({
    sistema: 'SIAC-ESTP',
    version: '1.0.0',
    descripcion: 'Sistema Interno de Aseguramiento de la Calidad - Educación Superior Técnico Profesional',
    endpoints: [
      'POST /api/auth/register',
      'POST /api/auth/login',
      'POST /api/auth/logout',
      'GET  /api/auth/me',
      'GET  /api/planes',
      'GET  /api/evidencias',
      'GET  /api/dashboard/kpis',
      'GET  /api/dashboard/resumen',
      'GET  /api/notificaciones',
      'GET  /api/usuarios',
    ],
  });
});

// ─── Middleware de manejo de errores global ──────────────────────────
// Captura errores no controlados en cualquier ruta y responde con JSON
app.use((err, req, res, _next) => {
  console.error('❌ Error no controlado:', err.stack || err.message);

  // Errores de Multer (archivos)
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({
      error: 'El archivo excede el tamaño máximo permitido (20 MB).',
    });
  }

  if (err.message && err.message.includes('Tipo de archivo no permitido')) {
    return res.status(400).json({ error: err.message });
  }

  res.status(err.status || 500).json({
    error: 'Error interno del servidor.',
    detalle: process.env.NODE_ENV !== 'production' ? err.message : undefined,
  });
});

// ─── Iniciar servidor ───────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`🚀 SIAC-ESTP corriendo en http://localhost:${PORT}`);
  console.log(`📋 API disponible en http://localhost:${PORT}/api`);
  console.log(`🔐 Login disponible en http://localhost:${PORT}/login.html`);
});
