/**
 * Rutas de Evidencias Documentales (HU-03)
 * Gestión de archivos de evidencia para acreditación CNA.
 * Usa Multer para la carga de archivos con validación de tipo y tamaño.
 */

const { Router } = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const pool = require('../config/database');

const router = Router();

// ─── Extensiones permitidas ─────────────────────────────────────────
const EXTENSIONES_PERMITIDAS = ['.pdf', '.doc', '.docx', '.xls', '.xlsx'];

// ─── Configuración de Multer ────────────────────────────────────────
// Almacenamiento en disco con nombres UUID para evitar colisiones
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '..', '..', 'uploads');
    // Crear directorio si no existe
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Generar nombre único con UUID + extensión original
    const ext = path.extname(file.originalname).toLowerCase();
    const nombreUnico = `${uuidv4()}${ext}`;
    cb(null, nombreUnico);
  },
});

// Filtro de tipos de archivo: solo extensiones permitidas
const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (EXTENSIONES_PERMITIDAS.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error(
      `Tipo de archivo no permitido: ${ext}. Extensiones válidas: ${EXTENSIONES_PERMITIDAS.join(', ')}`
    ));
  }
};

// Instancia de Multer con límite de 20 MB
const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 20 * 1024 * 1024 }, // 20 MB máximo
});

// ─────────────────────────────────────────────────────────────────────
// GET /api/evidencias
// Listar todas las evidencias con el nombre de quien las subió
// ─────────────────────────────────────────────────────────────────────
router.get('/', async (req, res, next) => {
  try {
    const { rows } = await pool.query(`
      SELECT
        e.id,
        e.nombre_archivo,
        e.nombre_original,
        e.extension,
        e.tamano_bytes,
        e.criterio_cna,
        e.estandar_cna,
        e.subido_por,
        u.nombre AS subido_por_nombre,
        e.created_at
      FROM evidencias e
      LEFT JOIN usuarios u ON e.subido_por = u.id
      ORDER BY e.created_at DESC
    `);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────────────
// POST /api/evidencias
// Subir un archivo de evidencia con metadatos CNA
// Body (multipart/form-data): archivo, criterio_cna, estandar_cna, subido_por
// ─────────────────────────────────────────────────────────────────────
router.post('/', upload.single('archivo'), async (req, res, next) => {
  try {
    // Verificar que se recibió un archivo
    if (!req.file) {
      return res.status(400).json({
        error: 'No se recibió ningún archivo. Campo requerido: "archivo".',
      });
    }

    const { criterio_cna, estandar_cna, subido_por } = req.body;
    const archivo = req.file;
    const extension = path.extname(archivo.originalname).toLowerCase();

    // Registrar la evidencia en la base de datos
    const { rows } = await pool.query(`
      INSERT INTO evidencias
        (nombre_archivo, nombre_original, extension, tamano_bytes, criterio_cna, estandar_cna, subido_por)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `, [
      archivo.filename,
      archivo.originalname,
      extension,
      archivo.size,
      criterio_cna || null,
      estandar_cna || null,
      subido_por || null,
    ]);

    res.status(201).json(rows[0]);
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────────────
// DELETE /api/evidencias/:id
// Eliminar una evidencia: borra el registro de la BD y el archivo físico
// ─────────────────────────────────────────────────────────────────────
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    // Primero obtener el nombre del archivo para eliminarlo del disco
    const evidencia = await pool.query(
      'SELECT * FROM evidencias WHERE id = $1', [id]
    );

    if (evidencia.rows.length === 0) {
      return res.status(404).json({ error: 'Evidencia no encontrada.' });
    }

    const nombreArchivo = evidencia.rows[0].nombre_archivo;

    // Eliminar registro de la base de datos
    await pool.query('DELETE FROM evidencias WHERE id = $1', [id]);

    // Intentar eliminar el archivo físico del disco
    const rutaArchivo = path.join(__dirname, '..', '..', 'uploads', nombreArchivo);
    if (fs.existsSync(rutaArchivo)) {
      fs.unlinkSync(rutaArchivo);
      console.log(`🗑️ Archivo eliminado del disco: ${nombreArchivo}`);
    }

    res.json({
      mensaje: 'Evidencia eliminada exitosamente.',
      evidencia: evidencia.rows[0],
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
