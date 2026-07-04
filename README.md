# Sistema Interno de Aseguramiento de la Calidad (SIAC-ESTP)

Este repositorio contiene la pila de servicios contenerizada para el **Sistema Interno de Aseguramiento de la Calidad para Educación Superior Técnico Profesional (SIAC-ESTP)**. La solución está diseñada para desplegarse de manera robusta y segura detrás de un proxy inverso (`nginx-proxy`) con soporte para certificados gestionados externamente (ej. por Cloudflare).

---

## 🚀 Arquitectura de la Solución

El sistema se compone de tres servicios principales interconectados bajo redes Docker:

1. **Base de Datos (`db`)**: PostgreSQL 16 que almacena los datos de calidad y evidencias.
2. **Aplicación Web (`app`)**: Backend y frontend en Node.js/Express en el puerto `3000`.
3. **Administración (`pgadmin`)**: Interfaz visual pgAdmin 4 para la gestión de la base de datos.

```mermaid
graph TD
    Client[Cliente / Navegador] -->|HTTPS| CF[Cloudflare CDN / SSL]
    CF -->|HTTP / Puerto 80| NP[Nginx Proxy VPS]
    
    subgraph Red Docker: nginx-proxy
        NP -->|siac.puelolabs.cl| APP[siac-estp-app]
        NP -->|pgadmin-siac.puelolabs.cl| PGA[siac-estp-pgadmin]
    end

    subgraph Red Docker: default
        APP -->|Puerto 5432| DB[(siac-estp-db)]
        PGA -->|Puerto 5432| DB
    end
```

---

## 🛠️ Requisitos Previos

* Docker Engine 20.10+
* Docker Compose v2.0+
* Una red Docker externa llamada `nginx-proxy` (donde corre el proxy inverso principal).

---

## ⚙️ Configuración e Instalación

### 1. Variables de Entorno
Crea un archivo `.env` en la raíz del proyecto basándote en la siguiente plantilla:

```env
PORT=3000
DB_USER=siac_user
DB_PASSWORD=siac_secure_password
DB_HOST=db
DB_PORT=5432
DB_NAME=siac_db
SESSION_SECRET=tu_secreto_super_seguro
```

### 2. Archivos Especiales de Configuración (pgAdmin)
Para solventar incompatibilidades de la versión moderna de pgAdmin 4 con proxies y Cloudflare, el repositorio cuenta con un archivo [session.py](session.py). Este archivo realiza la decodificación manual de las cookies de sesión que son enviadas con codificación URL por el navegador, previniendo fallos aleatorios de sesión (`401 Unauthorized`).

Se monta automáticamente en el contenedor a través de `docker-compose.yml`:
```yaml
    volumes:
      - pgadmin_data:/var/lib/pgadmin
      - ./session.py:/pgadmin4/pgadmin/utils/session.py
```

### 3. Despliegue de los Servicios
Ejecuta el siguiente comando para construir e iniciar los servicios en segundo plano:

```bash
docker compose up -d --build
```

---

## 🔍 Solución de Problemas (Troubleshooting)

### Error de "Página en Blanco" en pgAdmin después de Loguearse
Este comportamiento ocurre comúnmente detrás de proxies/CDNs y es resuelto en esta configuración mediante:
1. **Decodificación de Cookies**: El archivo personalizado [session.py](session.py) previene la invalidación de la sesión debido a firmas de cookies que contienen caracteres especiales URL-encoded (ej. `%2F`).
2. **Conflicto de Referer (CSRF) bajo Cloudflare Flexible**: 
   Dado que Cloudflare se conecta por HTTP (puerto 80) pero el cliente usa HTTPS, `Flask-WTF` puede rechazar las peticiones por disparidad de origen/puertos. Hemos desactivado el chequeo estricto del referer en SSL y desactivado el conteo de puertos en el proxy usando:
   * `PGADMIN_CONFIG_WTF_CSRF_SSL_STRICT: False`
   * `PGADMIN_CONFIG_PROXY_X_PORT_COUNT: 0`
