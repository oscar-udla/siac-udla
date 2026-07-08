/**
 * Rutas de Autenticación — SIAC-ESTP
 * Endpoints para registro, login, logout y consulta de sesión.
 */

const { Router } = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/database');
const { requireAuth, JWT_SECRET } = require('../middleware/auth');

const router = Router();

// Roles válidos del sistema
const ROLES_VALIDOS = [
  'Analista Institucional',
  'Jefe de Carrera',
  'Evaluador Comité',
  'Rector',
  'Director Académico',
];

/**
 * Genera un JWT con los datos del usuario.
 * Expira en 24 horas.
 */
function generateToken(user) {
  return jwt.sign(
    {
      id: user.id,
      nombre: user.nombre,
      email: user.email,
      rol: user.rol,
    },
    JWT_SECRET,
    { expiresIn: '24h' }
  );
}

/**
 * Configura la cookie HttpOnly con el token JWT.
 */
function setTokenCookie(res, token) {
  res.cookie('siac_token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 24 * 60 * 60 * 1000, // 24 horas
    path: '/',
  });
}

// ─────────────────────────────────────────────────────────────────────
// POST /api/auth/register
// Registro de nuevo usuario
// ─────────────────────────────────────────────────────────────────────
router.post('/register', async (req, res, next) => {
  try {
    const { nombre, email, password, rol } = req.body;

    // Validaciones
    if (!nombre || !email || !password || !rol) {
      return res.status(400).json({
        error: 'Todos los campos son obligatorios: nombre, email, password, rol.',
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        error: 'La contraseña debe tener al menos 6 caracteres.',
      });
    }

    if (!ROLES_VALIDOS.includes(rol)) {
      return res.status(400).json({
        error: `Rol no válido. Roles permitidos: ${ROLES_VALIDOS.join(', ')}`,
      });
    }

    // Verificar email duplicado
    const existing = await pool.query(
      'SELECT id FROM usuarios WHERE email = $1',
      [email]
    );

    if (existing.rows.length > 0) {
      return res.status(409).json({
        error: 'Ya existe un usuario registrado con ese email.',
      });
    }

    // Hashear contraseña
    const password_hash = await bcrypt.hash(password, 10);

    // Insertar usuario
    const { rows } = await pool.query(
      `INSERT INTO usuarios (nombre, email, password_hash, rol)
       VALUES ($1, $2, $3, $4)
       RETURNING id, nombre, email, rol, created_at`,
      [nombre, email, password_hash, rol]
    );

    const user = rows[0];

    // Generar token y establecer cookie
    const token = generateToken(user);
    setTokenCookie(res, token);

    res.status(201).json({
      mensaje: 'Usuario registrado exitosamente.',
      usuario: {
        id: user.id,
        nombre: user.nombre,
        email: user.email,
        rol: user.rol,
      },
    });
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────────────
// POST /api/auth/login
// Iniciar sesión
// ─────────────────────────────────────────────────────────────────────
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        error: 'Email y contraseña son obligatorios.',
      });
    }

    // Buscar usuario por email
    const { rows } = await pool.query(
      'SELECT id, nombre, email, password_hash, rol FROM usuarios WHERE email = $1',
      [email]
    );

    if (rows.length === 0) {
      return res.status(401).json({
        error: 'Credenciales incorrectas.',
      });
    }

    const user = rows[0];

    // Verificar que el usuario tenga contraseña configurada
    if (!user.password_hash) {
      return res.status(401).json({
        error: 'Este usuario no tiene contraseña configurada. Contacte al administrador.',
      });
    }

    // Comparar contraseña
    const isValid = await bcrypt.compare(password, user.password_hash);

    if (!isValid) {
      return res.status(401).json({
        error: 'Credenciales incorrectas.',
      });
    }

    // Generar token y establecer cookie
    const token = generateToken(user);
    setTokenCookie(res, token);

    res.json({
      mensaje: 'Inicio de sesión exitoso.',
      usuario: {
        id: user.id,
        nombre: user.nombre,
        email: user.email,
        rol: user.rol,
      },
    });
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────────────
// POST /api/auth/logout
// Cerrar sesión (limpiar cookie)
// ─────────────────────────────────────────────────────────────────────
router.post('/logout', (_req, res) => {
  res.clearCookie('siac_token', { path: '/' });
  res.json({ mensaje: 'Sesión cerrada exitosamente.' });
});

// ─────────────────────────────────────────────────────────────────────
// GET /api/auth/me
// Obtener datos del usuario autenticado
// ─────────────────────────────────────────────────────────────────────
router.get('/me', requireAuth, (req, res) => {
  res.json({
    id: req.user.id,
    nombre: req.user.nombre,
    email: req.user.email,
    rol: req.user.rol,
  });
});

module.exports = router;
