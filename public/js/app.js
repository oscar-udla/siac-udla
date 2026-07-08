/**
 * ============================================================
 * SIAC-ESTP — Utilidades Globales (app.js)
 * ============================================================
 * Funciones compartidas por todas las páginas del sistema.
 * ============================================================
 */

// ── Base URL de la API (mismo origen) ───────────────────────
const API_BASE = '';

/**
 * Wrapper para fetch con manejo de errores.
 * Devuelve la respuesta parseada como JSON.
 *
 * @param {string} endpoint  - Ruta relativa, ej. '/api/planes'
 * @param {object} options   - Opciones adicionales de fetch
 * @returns {Promise<any>}   - Datos JSON de la respuesta
 */
async function fetchAPI(endpoint, options = {}) {
  try {
    const defaultHeaders = {};

    // Solo agregar Content-Type si no es FormData
    if (!(options.body instanceof FormData)) {
      defaultHeaders['Content-Type'] = 'application/json';
    }

    const config = {
      ...options,
      headers: {
        ...defaultHeaders,
        ...options.headers,
      },
    };

    const response = await fetch(`${API_BASE}${endpoint}`, config);

    // Si la respuesta no tiene cuerpo (204 No Content)
    if (response.status === 204) {
      return null;
    }

    const data = await response.json();

    if (!response.ok) {
      const errorMessage = data.error || data.message || `Error ${response.status}`;
      throw new Error(errorMessage);
    }

    return data;
  } catch (error) {
    console.error(`[fetchAPI] ${endpoint}:`, error);
    throw error;
  }
}

/**
 * Muestra un banner de alerta en la esquina superior derecha.
 * Se auto-oculta después de 5 segundos.
 *
 * @param {string} message - Texto del mensaje
 * @param {'success'|'error'|'warning'|'info'} type - Tipo de alerta
 */
function showAlert(message, type = 'info') {
  let container = document.getElementById('alert-container');

  // Crear contenedor si no existe
  if (!container) {
    container = document.createElement('div');
    container.id = 'alert-container';
    document.body.appendChild(container);
  }

  // Mapeo de iconos por tipo
  const icons = {
    success: '✅',
    error: '❌',
    warning: '⚠️',
    info: 'ℹ️',
  };

  const alertEl = document.createElement('div');
  alertEl.className = `alert alert--${type}`;
  alertEl.innerHTML = `
    <span>${icons[type] || ''}</span>
    <span>${message}</span>
    <button class="alert__close" onclick="this.parentElement.remove()">✕</button>
  `;

  container.appendChild(alertEl);

  // Auto-dismiss después de 5 segundos
  setTimeout(() => {
    if (alertEl.parentElement) {
      alertEl.style.opacity = '0';
      alertEl.style.transform = 'translateX(20px)';
      alertEl.style.transition = 'all 300ms ease';
      setTimeout(() => alertEl.remove(), 300);
    }
  }, 5000);
}

/**
 * Formatea una fecha ISO a formato DD/MM/YYYY legible.
 *
 * @param {string} dateString - Fecha en formato ISO
 * @returns {string} - Fecha formateada
 */
function formatDate(dateString) {
  if (!dateString) return '—';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return '—';

  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();

  return `${day}/${month}/${year}`;
}

/**
 * Formatea bytes a formato legible (KB, MB).
 *
 * @param {number} bytes - Tamaño en bytes
 * @returns {string} - Tamaño formateado
 */
function formatFileSize(bytes) {
  if (!bytes || bytes === 0) return '0 B';

  const units = ['B', 'KB', 'MB', 'GB'];
  let unitIndex = 0;
  let size = bytes;

  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex++;
  }

  return `${size.toFixed(unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`;
}

/**
 * Devuelve la clase CSS correspondiente al badge de estado.
 *
 * @param {string} estado - Estado del plan/acción
 * @returns {string} - Clase CSS del badge
 */
function getStatusBadgeClass(estado) {
  if (!estado) return 'badge';
  const normalized = estado.toLowerCase().trim();

  if (normalized === 'abierta' || normalized === 'pendiente') {
    return 'badge badge--abierta';
  }
  if (normalized === 'en proceso' || normalized === 'en_proceso') {
    return 'badge badge--en-proceso';
  }
  if (normalized === 'cerrada' || normalized === 'completada') {
    return 'badge badge--cerrada';
  }

  return 'badge badge--info';
}

/**
 * Devuelve el icono emoji correspondiente al tipo de archivo.
 *
 * @param {string} filename - Nombre del archivo
 * @returns {string} - Emoji del tipo de archivo
 */
function getFileTypeIcon(filename) {
  if (!filename) return '📎';
  const ext = filename.split('.').pop().toLowerCase();

  const icons = {
    pdf: '📄',
    doc: '📝',
    docx: '📝',
    xls: '📊',
    xlsx: '📊',
    ppt: '📑',
    pptx: '📑',
    jpg: '🖼️',
    jpeg: '🖼️',
    png: '🖼️',
  };

  return icons[ext] || '📎';
}

/**
 * Devuelve la clase CSS para el contenedor del icono de archivo.
 *
 * @param {string} filename - Nombre del archivo
 * @returns {string} - Clase CSS
 */
function getFileIconClass(filename) {
  if (!filename) return 'file-item__icon file-item__icon--default';
  const ext = filename.split('.').pop().toLowerCase();

  if (ext === 'pdf') return 'file-item__icon file-item__icon--pdf';
  if (ext === 'doc' || ext === 'docx') return 'file-item__icon file-item__icon--word';
  if (ext === 'xls' || ext === 'xlsx') return 'file-item__icon file-item__icon--excel';

  return 'file-item__icon file-item__icon--default';
}

/**
 * Efecto de contador animado para las tarjetas de estadísticas.
 *
 * @param {HTMLElement} element - Elemento donde mostrar el número
 * @param {number} target - Valor objetivo
 * @param {string} suffix - Sufijo opcional (ej. '%')
 * @param {number} duration - Duración de la animación en ms
 */
function animateCounter(element, target, suffix = '', duration = 800) {
  const start = 0;
  const startTime = performance.now();

  function update(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);

    // Easing: ease-out cubic
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = Math.round(start + (target - start) * eased);

    element.textContent = current + suffix;

    if (progress < 1) {
      requestAnimationFrame(update);
    }
  }

  requestAnimationFrame(update);
}

/* ── Inicialización al cargar el DOM ─────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  // ── Verificar sesión (redirigir al login si no autenticado) ──
  checkSession();

  // Resaltar link activo del sidebar según la página actual
  const currentPage = window.location.pathname.split('/').pop() || 'index.html';
  const sidebarLinks = document.querySelectorAll('.sidebar__link');

  sidebarLinks.forEach((link) => {
    const href = link.getAttribute('href');
    if (!href) return;

    const linkPage = href.split('/').pop();

    if (linkPage === currentPage) {
      link.classList.add('active');
    } else {
      link.classList.remove('active');
    }
  });

  // Hamburger toggle para móvil
  const hamburger = document.querySelector('.hamburger');
  const sidebar = document.querySelector('.sidebar');
  const overlay = document.querySelector('.sidebar-overlay');

  if (hamburger && sidebar) {
    hamburger.addEventListener('click', () => {
      sidebar.classList.toggle('open');
      if (overlay) overlay.classList.toggle('active');
    });

    if (overlay) {
      overlay.addEventListener('click', () => {
        sidebar.classList.remove('open');
        overlay.classList.remove('active');
      });
    }
  }
});

/**
 * Verifica si el usuario tiene una sesión activa.
 * Si no, redirige a login.html.
 * Si sí, muestra los datos del usuario en el sidebar.
 */
async function checkSession() {
  // No verificar sesión en la página de login
  const currentPage = window.location.pathname.split('/').pop() || 'index.html';
  if (currentPage === 'login.html') return;

  try {
    const response = await fetch('/api/auth/me');

    if (!response.ok) {
      window.location.href = 'login.html';
      return;
    }

    const user = await response.json();
    renderUserIndicator(user);
  } catch (err) {
    console.error('[checkSession] Error:', err);
    window.location.href = 'login.html';
  }
}

/**
 * Renderiza el indicador de usuario logueado en el sidebar footer.
 */
function renderUserIndicator(user) {
  const sidebarFooter = document.querySelector('.sidebar__footer');
  if (!sidebarFooter) return;

  // Obtener iniciales del nombre
  const initials = user.nombre
    .split(' ')
    .map(n => n.charAt(0))
    .slice(0, 2)
    .join('')
    .toUpperCase();

  sidebarFooter.innerHTML = `
    <div class="sidebar__user">
      <div class="sidebar__user-avatar">${initials}</div>
      <div class="sidebar__user-info">
        <div class="sidebar__user-name">${user.nombre}</div>
        <div class="sidebar__user-role">${user.rol}</div>
      </div>
      <button class="sidebar__logout-btn" id="btn-logout" title="Cerrar Sesión">🚪</button>
    </div>
  `;

  // Manejar logout
  const logoutBtn = document.getElementById('btn-logout');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', handleLogout);
  }
}

/**
 * Cierra la sesión del usuario.
 */
async function handleLogout() {
  try {
    await fetch('/api/auth/logout', { method: 'POST' });
  } catch {
    // Ignorar errores de red, limpiar de todas formas
  }
  window.location.href = 'login.html';
}

