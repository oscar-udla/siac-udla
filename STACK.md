# 📦 Stack Tecnológico — SIAC-ESTP

**Sistema Interno de Aseguramiento de la Calidad para Educación Superior Técnico Profesional**
Versión 1.0.0

---

## 🏗️ Arquitectura General

```
  Cliente (Navegador)
        │
        ▼
  Cloudflare (SSL/CDN)
        │
        ▼
  nginx-proxy (Reverse Proxy VPS)
        │
        ├──► siac.puelolabs.cl ──► Node.js/Express (Puerto 3000)
        │                                │
        │                                ▼
        │                          PostgreSQL 16 (Puerto 5432)
        │                                ▲
        └──► pgadmin-siac.puelolabs.cl ──► pgAdmin 4 (Puerto 80)
```

---

## 🖥️ Backend

| Tecnología | Versión | Descripción |
|------------|---------|-------------|
| **Node.js** | 20 (Alpine) | Runtime JavaScript del servidor |
| **Express** | 4.21.2 | Framework web minimalista para la API REST |
| **PostgreSQL** | 16 (Alpine) | Base de datos relacional principal |

---

## 🌐 Frontend

| Tecnología | Descripción |
|------------|-------------|
| **HTML5** | Estructura semántica de las páginas |
| **CSS3 (Vanilla)** | Design system propio con custom properties, flexbox, grid |
| **JavaScript (ES6+)** | Lógica del cliente, fetch API, manipulación del DOM |
| **Google Fonts — Inter** | Tipografía principal (weights: 300–800) |

---

## 📚 Librerías NPM — Producción

| Librería | Versión | Propósito |
|----------|---------|-----------|
| `express` | ^4.21.2 | Framework HTTP. Manejo de rutas, middlewares y respuestas JSON |
| `pg` | ^8.13.1 | Driver PostgreSQL para Node.js. Pool de conexiones reutilizables |
| `bcryptjs` | ^3.0.3 | Hash de contraseñas con bcrypt (implementación pura JS, sin compilación nativa) |
| `jsonwebtoken` | ^9.0.3 | Generación y verificación de tokens JWT para autenticación |
| `cookie-parser` | ^1.4.7 | Parseo de cookies HTTP. Extrae el token JWT de las cookies del request |
| `cors` | ^2.8.5 | Middleware para habilitar Cross-Origin Resource Sharing |
| `dotenv` | ^16.4.7 | Carga variables de entorno desde archivo `.env` |
| `multer` | ^1.4.5-lts.1 | Middleware para manejo de archivos multipart/form-data (subida de evidencias) |
| `uuid` | ^11.1.0 | Generación de identificadores únicos UUID v4 para nombres de archivos |

## 📚 Librerías NPM — Desarrollo

| Librería | Versión | Propósito |
|----------|---------|-----------|
| `nodemon` | ^3.1.9 | Reinicio automático del servidor al detectar cambios en archivos |

---

## 📡 CDNs y Recursos Externos

| Recurso | URL | Uso |
|---------|-----|-----|
| **Chart.js** | `cdn.jsdelivr.net/npm/chart.js@4.4.7` | Gráficos interactivos en el dashboard (barras, doughnut, horizontales) |
| **Google Fonts** | `fonts.googleapis.com` | Tipografía Inter para toda la interfaz |

---

## 🐳 Infraestructura Docker

### Imágenes

| Servicio | Imagen | Propósito |
|----------|--------|-----------|
| `app` | `node:20-alpine` (build propio) | Servidor Express + archivos estáticos |
| `db` | `postgres:16-alpine` | Base de datos PostgreSQL |
| `pgadmin` | `dpage/pgadmin4:latest` | Interfaz visual de administración de BD |

### Redes Docker

| Red | Tipo | Propósito |
|-----|------|-----------|
| `default` | Interna (bridge) | Comunicación entre `app`, `db` y `pgadmin` |
| `nginx-proxy` | Externa | Integración con el reverse proxy del VPS |

### Volúmenes

| Volumen | Propósito |
|---------|-----------|
| `pgdata` | Persistencia de datos PostgreSQL |
| `pgadmin_data` | Persistencia de configuración pgAdmin |
| `./uploads` (bind mount) | Almacenamiento de archivos de evidencias subidas |
| `./src`, `./public` (bind mounts) | Hot-reload en desarrollo |

---

## 🔐 Seguridad y Autenticación

| Componente | Tecnología | Detalle |
|------------|------------|---------|
| **Hash de contraseñas** | bcrypt (10 salt rounds) | Via `bcryptjs`, sin dependencias nativas |
| **Tokens de sesión** | JWT (HS256) | Firmados con `JWT_SECRET`, expiración 24h |
| **Almacenamiento del token** | Cookie HttpOnly | Protección contra XSS, `SameSite=Lax` |
| **SSL/TLS** | Cloudflare (externo) | Certificados gestionados por Cloudflare |
| **Protección CSRF pgAdmin** | Configuración custom | Parches para compatibilidad con Cloudflare Flexible SSL |

---

## 🗄️ Esquema de Base de Datos

```
  USUARIOS ──────────┬──────────── PLANES_MEJORA ──── ACCIONES_CORRECTIVAS
  (id, nombre,       │            (id, titulo,         (id, plan_id,
   email, password,  │             descripcion,         descripcion,
   rol, created_at)  │             fecha_limite,        estado,
                     │             responsable_id,      fecha_inicio,
                     │             estado)              fecha_fin)
                     │
                     ├──────────── EVIDENCIAS
                     │            (id, nombre_archivo,
                     │             extension, tamano,
                     │             criterio_cna,
                     │             estandar_cna,
                     │             subido_por)
                     │
                     ├──────────── NOTIFICACIONES
                     │            (id, usuario_id,
                     │             tipo, asunto,
                     │             mensaje, estado_envio)
                     │
                     └──           ESTUDIANTES
                                  (id, rut, nombre,
                                   carrera, anio_ingreso,
                                   estado_academico,
                                   persistencia_primer_anio)
```

### Tablas

| Tabla | Registros Seed | Propósito |
|-------|---------------|-----------|
| `usuarios` | 7 | Usuarios del sistema con roles institucionales |
| `planes_mejora` | 6 | Planes de mejora institucional con seguimiento |
| `acciones_correctivas` | 14 | Acciones específicas asociadas a planes |
| `evidencias` | 7 | Metadatos de documentos para acreditación CNA |
| `estudiantes` | 20 | Datos de progresión académica para métricas |
| `notificaciones` | 3 | Sistema de notificaciones simuladas |

---

## 📁 Estructura del Proyecto

```
SIAC-ESTP/
├── .env                          # Variables de entorno
├── .gitignore
├── Dockerfile                    # Build de la imagen Node.js
├── docker-compose.yml            # Orquestación de servicios
├── package.json                  # Dependencias NPM
├── session.py                    # Parche de sesión para pgAdmin
│
├── db/
│   └── init.sql                  # Schema + seed data de PostgreSQL
│
├── src/
│   ├── server.js                 # Punto de entrada Express
│   ├── config/
│   │   └── database.js           # Pool de conexiones PostgreSQL
│   ├── middleware/
│   │   └── auth.js               # Middleware JWT (requireAuth)
│   └── routes/
│       ├── auth.js               # Login, registro, logout, me
│       ├── planes.js             # CRUD planes de mejora
│       ├── evidencias.js         # Gestión de evidencias
│       ├── dashboard.js          # KPIs y métricas
│       ├── notificaciones.js     # Notificaciones simuladas
│       └── usuarios.js           # Consulta de usuarios
│
├── public/
│   ├── index.html                # Dashboard principal
│   ├── login.html                # Página de login/registro
│   ├── planes.html               # Gestión de planes de mejora
│   ├── evidencias.html           # Repositorio de evidencias
│   ├── css/
│   │   └── styles.css            # Design system completo (~1800 líneas)
│   └── js/
│       ├── app.js                # Utilidades globales + auth check
│       ├── login.js              # Lógica de autenticación
│       ├── dashboard.js          # Gráficos y KPIs
│       ├── planes.js             # CRUD frontend de planes
│       └── evidencias.js         # Upload y gestión de evidencias
│
└── uploads/                      # Archivos de evidencias subidos
```

---

## ⚙️ Variables de Entorno

| Variable | Ejemplo | Descripción |
|----------|---------|-------------|
| `POSTGRES_USER` | `siac_user` | Usuario de PostgreSQL |
| `POSTGRES_PASSWORD` | `siac_pass_2026` | Contraseña de PostgreSQL |
| `POSTGRES_DB` | `siac_estp` | Nombre de la base de datos |
| `PORT` | `3000` | Puerto del servidor Express |
| `DATABASE_URL` | `postgresql://...@db:5432/siac_estp` | Connection string de PostgreSQL |
| `JWT_SECRET` | `siac_estp_jwt_secret_2026_dev` | Secreto para firmar tokens JWT |

---

## 🚀 Comandos de Despliegue

```bash
# Levantar todo el stack
docker compose up -d --build

# Ver logs en tiempo real
docker compose logs -f app

# Reconstruir desde cero (borra datos)
docker compose down -v && docker compose up -d --build

# Acceder a la BD directamente
docker compose exec db psql -U siac_user -d siac_estp
```
