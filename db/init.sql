-- =====================================================================
-- SIAC-ESTP: Script de inicialización de base de datos
-- Sistema Interno de Aseguramiento de la Calidad
-- Educación Superior Técnico Profesional
-- =====================================================================
-- Este script crea todas las tablas del sistema y las puebla con
-- datos de prueba representativos para desarrollo y demostración.
-- =====================================================================

-- ─────────────────────────────────────────────────────────────────────
-- TABLA: usuarios
-- Usuarios del sistema con roles institucionales definidos.
-- Cada rol corresponde a un actor de las historias de usuario.
-- ─────────────────────────────────────────────────────────────────────
CREATE TABLE usuarios (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password_hash VARCHAR(255),
    rol VARCHAR(50) NOT NULL CHECK (rol IN (
        'Analista Institucional',
        'Jefe de Carrera',
        'Evaluador Comité',
        'Rector',
        'Director Académico'
    )),
    created_at TIMESTAMP DEFAULT NOW()
);

-- ─────────────────────────────────────────────────────────────────────
-- TABLA: planes_mejora (HU-02)
-- Planes de mejora institucional con seguimiento de estado.
-- Cada plan tiene un responsable y puede contener múltiples acciones.
-- ─────────────────────────────────────────────────────────────────────
CREATE TABLE planes_mejora (
    id SERIAL PRIMARY KEY,
    titulo VARCHAR(200) NOT NULL,
    descripcion TEXT,
    fecha_limite DATE NOT NULL,
    responsable_id INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
    estado VARCHAR(20) NOT NULL DEFAULT 'Abierta' CHECK (estado IN (
        'Abierta',
        'En Proceso',
        'Cerrada'
    )),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- ─────────────────────────────────────────────────────────────────────
-- TABLA: acciones_correctivas
-- Acciones específicas asociadas a un plan de mejora.
-- Restricción: fecha_fin debe ser >= fecha_inicio si ambas existen.
-- ─────────────────────────────────────────────────────────────────────
CREATE TABLE acciones_correctivas (
    id SERIAL PRIMARY KEY,
    plan_id INTEGER NOT NULL REFERENCES planes_mejora(id) ON DELETE CASCADE,
    descripcion VARCHAR(500) NOT NULL,
    estado VARCHAR(20) NOT NULL DEFAULT 'Abierta' CHECK (estado IN (
        'Abierta',
        'En Proceso',
        'Cerrada'
    )),
    fecha_inicio DATE,
    fecha_fin DATE,
    created_at TIMESTAMP DEFAULT NOW(),
    CONSTRAINT chk_fechas CHECK (
        fecha_fin IS NULL OR fecha_inicio IS NULL OR fecha_fin >= fecha_inicio
    )
);

-- ─────────────────────────────────────────────────────────────────────
-- TABLA: evidencias (HU-03)
-- Repositorio de evidencias documentales para acreditación CNA.
-- Almacena metadatos del archivo; el archivo físico se guarda en disco.
-- Tamaño máximo permitido: 20 MB (20971520 bytes).
-- ─────────────────────────────────────────────────────────────────────
CREATE TABLE evidencias (
    id SERIAL PRIMARY KEY,
    nombre_archivo VARCHAR(255) NOT NULL,
    nombre_original VARCHAR(255) NOT NULL,
    extension VARCHAR(10) NOT NULL CHECK (extension IN (
        '.pdf', '.doc', '.docx', '.xls', '.xlsx'
    )),
    tamano_bytes INTEGER NOT NULL CHECK (
        tamano_bytes > 0 AND tamano_bytes <= 20971520
    ),
    criterio_cna VARCHAR(150),
    estandar_cna VARCHAR(150),
    subido_por INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

-- ─────────────────────────────────────────────────────────────────────
-- TABLA: estudiantes (HU-04 - Dashboard)
-- Datos de estudiantes para calcular métricas de progresión académica:
-- retención, persistencia primer año, tasas de titulación, etc.
-- ─────────────────────────────────────────────────────────────────────
CREATE TABLE estudiantes (
    id SERIAL PRIMARY KEY,
    rut VARCHAR(12) UNIQUE NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    carrera VARCHAR(100) NOT NULL,
    anio_ingreso INTEGER NOT NULL,
    estado_academico VARCHAR(30) NOT NULL DEFAULT 'Regular' CHECK (estado_academico IN (
        'Regular',
        'Suspendido',
        'Eliminado',
        'Egresado',
        'Titulado'
    )),
    persistencia_primer_anio BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT NOW()
);

-- ─────────────────────────────────────────────────────────────────────
-- TABLA: notificaciones
-- Sistema de notificaciones simuladas (no se envían correos reales).
-- Útil para demostrar el flujo de comunicación del sistema.
-- ─────────────────────────────────────────────────────────────────────
CREATE TABLE notificaciones (
    id SERIAL PRIMARY KEY,
    usuario_id INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
    tipo VARCHAR(50) NOT NULL DEFAULT 'correo',
    asunto VARCHAR(200) NOT NULL,
    mensaje TEXT,
    estado_envio VARCHAR(20) DEFAULT 'simulado' CHECK (estado_envio IN (
        'simulado',
        'enviado',
        'error'
    )),
    enviado_at TIMESTAMP DEFAULT NOW()
);


-- =====================================================================
-- DATOS DE PRUEBA (SEED DATA)
-- Datos representativos para desarrollo, pruebas y demostración.
-- =====================================================================

-- ─────────────────────────────────────────────────────────────────────
-- Usuarios: uno por cada rol + duplicados para roles frecuentes
-- ─────────────────────────────────────────────────────────────────────
INSERT INTO usuarios (nombre, email, password_hash, rol) VALUES
('María González', 'maria.gonzalez@instituto.cl', '$2b$10$0ADJxx6sXmX06fWXnHdm5utjAulU3Ak9X3USHnx.PMGiQhtEIWXB.', 'Analista Institucional'),
('Carlos Mendoza', 'carlos.mendoza@instituto.cl', '$2b$10$0ADJxx6sXmX06fWXnHdm5utjAulU3Ak9X3USHnx.PMGiQhtEIWXB.', 'Jefe de Carrera'),
('Patricia Soto', 'patricia.soto@instituto.cl', '$2b$10$0ADJxx6sXmX06fWXnHdm5utjAulU3Ak9X3USHnx.PMGiQhtEIWXB.', 'Evaluador Comité'),
('Roberto Díaz', 'roberto.diaz@instituto.cl', '$2b$10$0ADJxx6sXmX06fWXnHdm5utjAulU3Ak9X3USHnx.PMGiQhtEIWXB.', 'Rector'),
('Andrea Muñoz', 'andrea.munoz@instituto.cl', '$2b$10$0ADJxx6sXmX06fWXnHdm5utjAulU3Ak9X3USHnx.PMGiQhtEIWXB.', 'Director Académico'),
('Felipe Rojas', 'felipe.rojas@instituto.cl', '$2b$10$0ADJxx6sXmX06fWXnHdm5utjAulU3Ak9X3USHnx.PMGiQhtEIWXB.', 'Jefe de Carrera'),
('Claudia Vargas', 'claudia.vargas@instituto.cl', '$2b$10$0ADJxx6sXmX06fWXnHdm5utjAulU3Ak9X3USHnx.PMGiQhtEIWXB.', 'Evaluador Comité');

-- ─────────────────────────────────────────────────────────────────────
-- Planes de mejora: variedad de estados y fechas para pruebas
-- ─────────────────────────────────────────────────────────────────────
INSERT INTO planes_mejora (titulo, descripcion, fecha_limite, responsable_id, estado, created_at) VALUES
(
    'Actualización Malla Curricular Informática',
    'Revisar y actualizar la malla curricular de la carrera de Informática incorporando tecnologías emergentes como IA y Cloud Computing según observaciones de la auditoría interna 2025.',
    '2026-08-15', 2, 'En Proceso', '2026-06-01'
),
(
    'Mejora Infraestructura Laboratorios',
    'Renovar equipamiento de laboratorios de computación para cumplir con estándares mínimos de la CNA. Incluye actualización de software y hardware.',
    '2026-09-30', 2, 'Abierta', '2026-06-05'
),
(
    'Plan de Capacitación Docente',
    'Implementar programa de formación continua para docentes en metodologías activas de enseñanza y evaluación por competencias.',
    '2026-07-31', 6, 'En Proceso', '2026-05-15'
),
(
    'Fortalecimiento Vinculación con el Medio',
    'Establecer al menos 5 nuevos convenios de práctica profesional con empresas del sector TI para la carrera de Informática.',
    '2026-10-31', 6, 'Abierta', '2026-06-10'
),
(
    'Optimización Proceso de Titulación',
    'Reducir los tiempos de respuesta en el proceso de titulación de 90 a 45 días mediante digitalización completa del flujo documental.',
    '2026-06-30', 2, 'Cerrada', '2026-03-01'
),
(
    'Implementación Sistema de Tutorías',
    'Crear programa de tutorías entre pares para reducir la deserción en primer año, focalizando en asignaturas críticas.',
    '2026-12-15', 6, 'Abierta', '2026-06-20'
);

-- ─────────────────────────────────────────────────────────────────────
-- Acciones correctivas: distribuidas entre los planes existentes
-- ─────────────────────────────────────────────────────────────────────
INSERT INTO acciones_correctivas (plan_id, descripcion, estado, fecha_inicio, fecha_fin) VALUES
-- Plan 1: Actualización Malla Curricular
(1, 'Realizar estudio comparativo de mallas curriculares en universidades referentes del área TI', 'Cerrada', '2026-06-01', '2026-06-15'),
(1, 'Convocar mesa de trabajo con empleadores del sector para validar competencias', 'En Proceso', '2026-06-16', '2026-07-15'),
(1, 'Rediseñar programa de asignaturas del ciclo profesional', 'Abierta', '2026-07-16', '2026-08-10'),
-- Plan 2: Mejora Infraestructura Laboratorios
(2, 'Levantar inventario actual de equipos y software en laboratorios', 'En Proceso', '2026-06-10', '2026-06-30'),
(2, 'Cotizar equipamiento con al menos 3 proveedores certificados', 'Abierta', '2026-07-01', '2026-07-31'),
(2, 'Ejecutar renovación de hardware según priorización', 'Abierta', '2026-08-01', '2026-09-30'),
-- Plan 3: Capacitación Docente
(3, 'Diseñar módulos de capacitación en ABP y aula invertida', 'Cerrada', '2026-05-15', '2026-06-01'),
(3, 'Ejecutar primer taller de capacitación con 15 docentes', 'En Proceso', '2026-06-15', '2026-07-15'),
-- Plan 4: Vinculación con el Medio
(4, 'Identificar empresas TI potenciales en la región Metropolitana', 'En Proceso', '2026-06-10', '2026-07-10'),
(4, 'Preparar propuesta formal de convenio marco de prácticas', 'Abierta', '2026-07-15', '2026-08-15'),
-- Plan 5: Optimización Titulación (todas cerradas)
(5, 'Digitalizar formularios de solicitud de titulación', 'Cerrada', '2026-03-15', '2026-04-15'),
(5, 'Implementar firma electrónica en documentos de titulación', 'Cerrada', '2026-04-20', '2026-05-30'),
(5, 'Capacitar personal administrativo en nuevo flujo digital', 'Cerrada', '2026-06-01', '2026-06-20'),
-- Plan 6: Sistema de Tutorías
(6, 'Seleccionar tutores pares con mejor rendimiento académico', 'Abierta', '2026-07-01', '2026-07-15');

-- ─────────────────────────────────────────────────────────────────────
-- Evidencias documentales: metadatos de prueba (sin archivos físicos)
-- Asociadas a criterios y estándares CNA reales
-- ─────────────────────────────────────────────────────────────────────
INSERT INTO evidencias (nombre_archivo, nombre_original, extension, tamano_bytes, criterio_cna, estandar_cna, subido_por, created_at) VALUES
('a1b2c3d4-informe.pdf', 'Informe_Autoevaluacion_2025.pdf', '.pdf', 2458624, 'Propósitos Institucionales', 'Estándar 1 - Misión y Propósitos', 3, '2026-06-01'),
('e5f6g7h8-plan.docx', 'Plan_Mejora_Malla_Curricular.docx', '.docx', 1048576, 'Docencia y Resultados', 'Estándar 4 - Proceso de Enseñanza', 3, '2026-06-05'),
('i9j0k1l2-estadisticas.xlsx', 'Estadisticas_Retencion_2025.xlsx', '.xlsx', 524288, 'Docencia y Resultados', 'Estándar 5 - Dotación Docente', 7, '2026-06-08'),
('m3n4o5p6-acta.pdf', 'Acta_Comite_Calidad_Mayo2026.pdf', '.pdf', 1572864, 'Gestión Estratégica', 'Estándar 2 - Gobierno Institucional', 3, '2026-06-10'),
('q7r8s9t0-convenios.pdf', 'Convenios_Practica_Vigentes.pdf', '.pdf', 3145728, 'Vinculación con el Medio', 'Estándar 8 - Vinculación', 7, '2026-06-12'),
('u1v2w3x4-encuesta.xlsx', 'Resultados_Encuesta_Satisfaccion_2025.xlsx', '.xlsx', 786432, 'Docencia y Resultados', 'Estándar 6 - Proceso Formativo', 3, '2026-06-15'),
('y5z6a7b8-informe.doc', 'Informe_Progresion_Academica.doc', '.doc', 2097152, 'Docencia y Resultados', 'Estándar 7 - Resultados del Proceso', 7, '2026-06-18');

-- ─────────────────────────────────────────────────────────────────────
-- Estudiantes: datos para métricas de progresión académica
-- Distribución por carrera, año de ingreso y estado académico
-- ─────────────────────────────────────────────────────────────────────
INSERT INTO estudiantes (rut, nombre, carrera, anio_ingreso, estado_academico, persistencia_primer_anio) VALUES
-- Cohorte 2025 - Ingeniería en Informática
('12345678-9', 'Juan Pérez López', 'Ingeniería en Informática', 2025, 'Regular', true),
('12345679-7', 'Ana María Torres', 'Ingeniería en Informática', 2025, 'Regular', true),
('12345680-0', 'Diego Alejandro Ríos', 'Ingeniería en Informática', 2025, 'Suspendido', false),
('12345681-9', 'Valentina Paz Mora', 'Ingeniería en Informática', 2025, 'Regular', true),
('12345682-7', 'Sebastián Andrés Vega', 'Ingeniería en Informática', 2025, 'Eliminado', false),
-- Cohorte 2025 - Técnico en Programación
('12345683-5', 'Catalina Isabel Fuentes', 'Técnico en Programación', 2025, 'Regular', true),
('12345684-3', 'Matías Nicolás Bravo', 'Técnico en Programación', 2025, 'Regular', true),
('12345685-1', 'Francisca Belén Reyes', 'Técnico en Programación', 2025, 'Suspendido', false),
('12345686-K', 'Tomás Ignacio Herrera', 'Técnico en Programación', 2025, 'Regular', true),
-- Cohorte 2024 - Ingeniería en Informática
('12345687-8', 'Camila Andrea Silva', 'Ingeniería en Informática', 2024, 'Regular', true),
('12345688-6', 'Nicolás Esteban Pinto', 'Ingeniería en Informática', 2024, 'Regular', true),
('12345689-4', 'Javiera Constanza Ruiz', 'Ingeniería en Informática', 2024, 'Egresado', true),
('12345690-8', 'Benjamín Alonso Castro', 'Ingeniería en Informática', 2024, 'Regular', true),
-- Cohorte 2024 - Técnico en Programación
('12345691-6', 'Isidora Fernanda Lagos', 'Técnico en Programación', 2024, 'Titulado', true),
('12345692-4', 'Gabriel Arturo Medina', 'Técnico en Programación', 2024, 'Regular', true),
('12345693-2', 'Antonia Macarena Ortiz', 'Técnico en Programación', 2024, 'Eliminado', false),
-- Cohorte 2023
('12345694-0', 'Lucas Martín Espinoza', 'Ingeniería en Informática', 2023, 'Titulado', true),
('12345695-9', 'Emilia Sofía Contreras', 'Ingeniería en Informática', 2023, 'Regular', true),
('12345696-7', 'Agustín Felipe Navarro', 'Técnico en Programación', 2023, 'Egresado', true),
('12345697-5', 'Martina Alejandra Saavedra', 'Técnico en Programación', 2023, 'Regular', true);

-- ─────────────────────────────────────────────────────────────────────
-- Notificaciones de prueba (simuladas, no se envían correos reales)
-- ─────────────────────────────────────────────────────────────────────
INSERT INTO notificaciones (usuario_id, tipo, asunto, mensaje, estado_envio) VALUES
(2, 'correo', 'Asignación de acción correctiva', 'Se le ha asignado como responsable del plan de mejora: Actualización Malla Curricular. Favor revisar las acciones pendientes.', 'simulado'),
(6, 'correo', 'Recordatorio: Plan de mejora próximo a vencer', 'El plan Capacitación Docente tiene fecha límite el 31 de julio de 2026. Quedan 28 días.', 'simulado'),
(3, 'correo', 'Nueva evidencia cargada', 'Patricia Soto ha subido el documento: Informe_Autoevaluacion_2025.pdf al repositorio de evidencias.', 'simulado');

-- =====================================================================
-- FIN DEL SCRIPT DE INICIALIZACIÓN
-- =====================================================================
