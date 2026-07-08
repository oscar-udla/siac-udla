/**
 * Middleware de Autenticación — SIAC-ESTP
 * Verifica el JWT enviado como cookie HttpOnly.
 * Si es válido, adjunta los datos del usuario a req.user.
 */

const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'siac_estp_fallback_secret';

/**
 * Middleware que requiere autenticación.
 * Extrae el token de la cookie 'siac_token', lo verifica
 * y adjunta el payload del usuario a req.user.
 */
function requireAuth(req, res, next) {
  const token = req.cookies && req.cookies.siac_token;

  if (!token) {
    return res.status(401).json({
      error: 'No autenticado. Inicie sesión para continuar.',
    });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    // Token expirado o inválido
    res.clearCookie('siac_token');
    return res.status(401).json({
      error: 'Sesión expirada o inválida. Inicie sesión nuevamente.',
    });
  }
}

module.exports = { requireAuth, JWT_SECRET };
