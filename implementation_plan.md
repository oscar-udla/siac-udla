# Plan de Implementación: Despliegue de SIAC-ESTP en VPS

Este documento detalla el plan de implementación diseñado para desplegar el **Sistema Interno de Aseguramiento de la Calidad para Educación Superior Técnico Profesional (SIAC-ESTP)** en este VPS, integrándolo con la red del proxy inverso `nginx-proxy` existente y configurando el host virtual correspondiente. Dado que Cloudflare gestiona los certificados SSL, la comunicación entre Cloudflare y Nginx Proxy se realiza de forma segura a través de los hosts virtuales declarados.

---

## 📋 Objetivos

1. Configurar la pila de servicios dockerizada (`app`, `db`, `pgadmin`) bajo redes Docker aisladas.
2. Integrar el tráfico entrante de los subdominios `siac.puelolabs.cl` y `pgadmin-siac.puelolabs.cl` mediante el contenedor centralizado `nginx-proxy`.
3. Solucionar de forma permanente los problemas de persistencia de sesión y validación de origen (CSRF/Referer) en pgAdmin 4 provocados por la CDN de Cloudflare y la actualización del motor Werkzeug.

---

## 🛠️ Cambios Propuestos e Implementados

### 1. Configuración de Redes y Hosts Virtuales
Se modificó el archivo `docker-compose.yml` para:
* Conectar el servicio `app` (puerto `3000`) y `pgadmin` (puerto `80`) a la red externa `nginx-proxy`.
* Asignar las variables `VIRTUAL_HOST` y `VIRTUAL_PORT` correspondientes para permitir la autoconfiguración de Nginx.
* Quitar la exposición de puertos públicos al VPS (`3000` y `5050`) para evitar brechas de seguridad.

### 2. Parches de Estabilidad para pgAdmin 4
* **Deshabilitar la protección mejorada de cookies** (`PGADMIN_CONFIG_ENHANCED_COOKIE_PROTECTION: False`) para prevenir cierres de sesión por el cambio dinámico de las IPs de Cloudflare.
* **Corregir decodificación de cookies**: Integrar el archivo `session.py` con una decodificación explícita (`urllib.parse.unquote`) montado como volumen para solventar la incompatibilidad introducida en Werkzeug 3.x.
* **Bypass de validación de puerto y Referer SSL**:
  * `PGADMIN_CONFIG_WTF_CSRF_SSL_STRICT: False`
  * `PGADMIN_CONFIG_PROXY_X_PORT_COUNT: 0`
  Evitando el error de CSRF provocado por conexiones que llegan a Nginx Proxy sobre el puerto 80 (HTTP) pero que son visualizadas por el cliente sobre HTTPS.

---

## 🧪 Plan de Verificación y Pruebas

### Pruebas de Sintaxis y Levantamiento
* Comprobar la integridad de los archivos de Compose:
  ```bash
  docker compose config
  ```
* Levantar el stack y recrear la configuración:
  ```bash
  docker compose up -d --build
  ```

### Verificación de Enrutamiento y Logs
* Comprobar el estado y salud de los contenedores:
  ```bash
  docker compose ps
  ```
* Inspeccionar que `nginx-proxy` haya añadido correctamente los upstreams en `/etc/nginx/conf.d/default.conf`.

### Pruebas de Funcionamiento de pgAdmin
* Navegar a `https://pgadmin-siac.puelolabs.cl/` en el navegador.
* Iniciar sesión con el usuario administrador.
* Comprobar que tras el login no ocurran errores `401 Unauthorized` en el panel principal (verificación de persistencia de sesión).
