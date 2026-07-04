/**
 * ============================================================
 * SIAC-ESTP — Evidencias Documentales (evidencias.js)
 * ============================================================
 * Lógica para la carga, visualización y eliminación de
 * evidencias documentales con drag & drop, validación de
 * archivos, y criterios/estándares CNA dinámicos.
 * ============================================================
 */

// ── Estado del módulo ───────────────────────────────────────
let selectedFile = null; // Archivo seleccionado para subir

// ── Mapeo de estándares CNA por criterio ────────────────────
const ESTANDARES_CNA = {
  'Propósitos Institucionales': [
    'Declaración de misión y visión',
    'Propósitos y objetivos institucionales',
    'Integridad institucional',
    'Planificación y seguimiento',
  ],
  'Gestión Estratégica': [
    'Organización y gestión institucional',
    'Gestión de personas',
    'Gestión de recursos financieros',
    'Gestión de infraestructura y recursos de apoyo',
    'Análisis institucional',
  ],
  'Docencia y Resultados': [
    'Diseño y provisión de carreras y programas',
    'Proceso de enseñanza-aprendizaje',
    'Dotación académica',
    'Progresión de estudiantes',
    'Resultados del proceso formativo',
  ],
  'Vinculación con el Medio': [
    'Política y mecanismos de vinculación',
    'Información y difusión',
    'Impacto y retroalimentación',
  ],
};

// ── Extensiones de archivo permitidas ───────────────────────
const ALLOWED_EXTENSIONS = ['pdf', 'doc', 'docx', 'xls', 'xlsx'];
const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20 MB

document.addEventListener('DOMContentLoaded', () => {
  loadEvidencias();
  loadUsuariosEvidencias();
  setupDropzone();
  setupCriterioSelect();
  setupUploadButton();
});

/* ============================================================
   CARGA DE DATOS
   ============================================================ */

/**
 * Carga y muestra todas las evidencias registradas.
 */
async function loadEvidencias() {
  const tbody = document.getElementById('table-evidencias');
  if (!tbody) return;

  try {
    const evidencias = await fetchAPI('/api/evidencias');
    renderEvidenciasTable(evidencias);
  } catch (error) {
    showAlert('Error al cargar las evidencias.', 'error');
    tbody.innerHTML = '<tr><td colspan="8" class="table-empty">Error al cargar datos</td></tr>';
  }
}

/**
 * Carga la lista de usuarios para el select "Subido por".
 */
async function loadUsuariosEvidencias() {
  const select = document.getElementById('ev-subido-por');
  if (!select) return;

  try {
    const usuarios = await fetchAPI('/api/usuarios');
    select.innerHTML = '<option value="">Seleccione un usuario…</option>';

    if (Array.isArray(usuarios)) {
      usuarios.forEach((u) => {
        const opt = document.createElement('option');
        opt.value = u.id;
        opt.textContent = u.nombre || u.email || `Usuario #${u.id}`;
        select.appendChild(opt);
      });
    }
  } catch (error) {
    console.warn('No se pudieron cargar los usuarios:', error);
  }
}

/* ============================================================
   RENDERIZADO DE TABLA DE EVIDENCIAS
   ============================================================ */

/**
 * Renderiza la tabla de evidencias cargadas.
 * @param {Array} evidencias - Lista de evidencias
 */
function renderEvidenciasTable(evidencias) {
  const tbody = document.getElementById('table-evidencias');
  if (!tbody) return;

  if (!Array.isArray(evidencias) || evidencias.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8" class="table-empty">No hay evidencias registradas</td></tr>';
    return;
  }

  tbody.innerHTML = evidencias
    .map((ev) => {
      const filename = ev.nombre_archivo || ev.nombre || 'Archivo';
      const icon = getFileTypeIcon(filename);
      const iconClass = getFileIconClass(filename);
      const ext = filename.split('.').pop().toUpperCase();
      const size = formatFileSize(ev.tamano || ev.size || 0);
      const criterio = ev.criterio_cna || '—';
      const estandar = ev.estandar_cna || '—';
      const subidoPor = ev.subido_por_nombre || ev.subido_por || '—';
      const fecha = formatDate(ev.fecha_subida || ev.created_at);

      return `
        <tr>
          <td>
            <div class="flex items-center gap-2">
              <span class="${iconClass}">${icon}</span>
              <span class="fw-600">${escapeHTML(filename)}</span>
            </div>
          </td>
          <td><span class="badge badge--info">${ext}</span></td>
          <td>${size}</td>
          <td>${escapeHTML(criterio)}</td>
          <td>${escapeHTML(estandar)}</td>
          <td>${escapeHTML(subidoPor)}</td>
          <td>${fecha}</td>
          <td>
            <button class="btn btn--ghost btn--sm" style="color: var(--color-danger);"
              onclick="deleteEvidencia(${ev.id})">
              🗑 Eliminar
            </button>
          </td>
        </tr>
      `;
    })
    .join('');
}

/* ============================================================
   DRAG & DROP
   ============================================================ */

/**
 * Configura la zona de drag & drop y el input de archivo oculto.
 */
function setupDropzone() {
  const dropzone = document.getElementById('dropzone');
  const fileInput = document.getElementById('file-input');

  if (!dropzone || !fileInput) return;

  // ── Clic en la zona abre el selector de archivos ──
  dropzone.addEventListener('click', () => {
    fileInput.click();
  });

  // ── Eventos de drag & drop ──
  // Prevenir comportamiento por defecto del navegador
  ['dragenter', 'dragover', 'dragleave', 'drop'].forEach((event) => {
    dropzone.addEventListener(event, (e) => {
      e.preventDefault();
      e.stopPropagation();
    });
  });

  // Highlight visual al arrastrar sobre la zona
  dropzone.addEventListener('dragenter', () => {
    dropzone.classList.add('drag-over');
  });

  dropzone.addEventListener('dragover', () => {
    dropzone.classList.add('drag-over');
  });

  dropzone.addEventListener('dragleave', (e) => {
    // Solo quitar si realmente salimos de la dropzone
    if (!dropzone.contains(e.relatedTarget)) {
      dropzone.classList.remove('drag-over');
    }
  });

  dropzone.addEventListener('drop', (e) => {
    dropzone.classList.remove('drag-over');
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFileSelection(files[0]);
    }
  });

  // ── Selección desde input ──
  fileInput.addEventListener('change', () => {
    if (fileInput.files.length > 0) {
      handleFileSelection(fileInput.files[0]);
    }
  });
}

/**
 * Procesa el archivo seleccionado: validación y vista previa.
 * @param {File} file - Archivo seleccionado
 */
function handleFileSelection(file) {
  // Validar extensión
  const ext = file.name.split('.').pop().toLowerCase();
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    showAlert(`Tipo de archivo no permitido (.${ext}). Solo se aceptan: ${ALLOWED_EXTENSIONS.join(', ')}`, 'error');
    clearFileSelection();
    return;
  }

  // Validar tamaño
  if (file.size > MAX_FILE_SIZE) {
    showAlert(`El archivo excede el tamaño máximo de 20 MB (${formatFileSize(file.size)}).`, 'error');
    clearFileSelection();
    return;
  }

  // Guardar referencia y mostrar vista previa
  selectedFile = file;
  showFilePreview(file);
  updateUploadButton();
}

/**
 * Muestra la vista previa del archivo seleccionado.
 * @param {File} file - Archivo a previsualizar
 */
function showFilePreview(file) {
  const container = document.getElementById('file-preview-container');
  if (!container) return;

  const icon = getFileTypeIcon(file.name);
  const size = formatFileSize(file.size);
  const ext = file.name.split('.').pop().toUpperCase();

  container.innerHTML = `
    <div class="file-preview">
      <div class="file-preview__icon">${icon}</div>
      <div class="file-preview__info">
        <div class="file-preview__name">${escapeHTML(file.name)}</div>
        <div class="file-preview__meta">${ext} — ${size}</div>
      </div>
      <button class="file-preview__remove" onclick="clearFileSelection()" title="Quitar archivo">✕</button>
    </div>
  `;

  container.classList.remove('hidden');
}

/**
 * Limpia la selección de archivo.
 */
function clearFileSelection() {
  selectedFile = null;

  const container = document.getElementById('file-preview-container');
  if (container) {
    container.innerHTML = '';
    container.classList.add('hidden');
  }

  const fileInput = document.getElementById('file-input');
  if (fileInput) fileInput.value = '';

  updateUploadButton();
}

/**
 * Habilita o deshabilita el botón de subida según el estado.
 */
function updateUploadButton() {
  const btn = document.getElementById('btn-upload');
  if (btn) {
    btn.disabled = !selectedFile;
  }
}

/* ============================================================
   CRITERIO Y ESTÁNDAR CNA (selects dinámicos)
   ============================================================ */

/**
 * Configura el cambio dinámico de estándares según el criterio seleccionado.
 */
function setupCriterioSelect() {
  const criterioSelect = document.getElementById('ev-criterio');
  const estandarSelect = document.getElementById('ev-estandar');

  if (!criterioSelect || !estandarSelect) return;

  criterioSelect.addEventListener('change', () => {
    const criterio = criterioSelect.value;
    estandarSelect.innerHTML = '';

    if (!criterio) {
      estandarSelect.innerHTML = '<option value="">Primero seleccione un criterio…</option>';
      return;
    }

    const estandares = ESTANDARES_CNA[criterio] || [];

    // Opción por defecto
    const defaultOpt = document.createElement('option');
    defaultOpt.value = '';
    defaultOpt.textContent = 'Seleccione un estándar…';
    estandarSelect.appendChild(defaultOpt);

    estandares.forEach((estandar) => {
      const opt = document.createElement('option');
      opt.value = estandar;
      opt.textContent = estandar;
      estandarSelect.appendChild(opt);
    });
  });
}

/* ============================================================
   SUBIDA DE EVIDENCIA
   ============================================================ */

/**
 * Configura el evento del botón de subida.
 */
function setupUploadButton() {
  const btn = document.getElementById('btn-upload');
  if (!btn) return;

  btn.addEventListener('click', async () => {
    await uploadEvidencia();
  });
}

/**
 * Sube la evidencia al servidor vía POST con FormData.
 */
async function uploadEvidencia() {
  if (!selectedFile) {
    showAlert('Seleccione un archivo para subir.', 'error');
    return;
  }

  const criterio = document.getElementById('ev-criterio');
  const estandar = document.getElementById('ev-estandar');
  const subidoPor = document.getElementById('ev-subido-por');

  // Resetear errores
  [criterio, estandar, subidoPor].forEach((el) => {
    el.classList.remove('form-control--error');
  });

  // Validación
  let hasError = false;

  if (!criterio.value) {
    criterio.classList.add('form-control--error');
    hasError = true;
  }

  if (!estandar.value) {
    estandar.classList.add('form-control--error');
    hasError = true;
  }

  if (!subidoPor.value) {
    subidoPor.classList.add('form-control--error');
    hasError = true;
  }

  if (hasError) {
    showAlert('Complete todos los campos requeridos.', 'error');
    return;
  }

  // Construir FormData para enviar archivo + metadatos
  const formData = new FormData();
  formData.append('archivo', selectedFile);
  formData.append('criterio_cna', criterio.value);
  formData.append('estandar_cna', estandar.value);
  formData.append('subido_por', subidoPor.value);

  // Deshabilitar botón durante la carga
  const btn = document.getElementById('btn-upload');
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<span>⏳</span> Subiendo…';
  }

  try {
    await fetchAPI('/api/evidencias', {
      method: 'POST',
      body: formData,
      // No enviar Content-Type (el navegador lo agrega con boundary)
    });

    showAlert('Evidencia subida exitosamente.', 'success');

    // Limpiar formulario
    clearFileSelection();
    criterio.value = '';
    estandar.innerHTML = '<option value="">Primero seleccione un criterio…</option>';
    subidoPor.value = '';

    // Recargar tabla
    loadEvidencias();
  } catch (error) {
    showAlert(`Error al subir la evidencia: ${error.message}`, 'error');
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = '<span>⬆️</span> Subir Evidencia';
    }
    updateUploadButton();
  }
}

/* ============================================================
   ELIMINAR EVIDENCIA
   ============================================================ */

/**
 * Elimina una evidencia después de confirmación.
 * @param {number} evidenciaId - ID de la evidencia a eliminar
 */
async function deleteEvidencia(evidenciaId) {
  const confirmed = confirm('¿Está seguro de que desea eliminar esta evidencia? Esta acción no se puede deshacer.');
  if (!confirmed) return;

  try {
    await fetchAPI(`/api/evidencias/${evidenciaId}`, {
      method: 'DELETE',
    });

    showAlert('Evidencia eliminada correctamente.', 'success');
    loadEvidencias();
  } catch (error) {
    showAlert(`Error al eliminar la evidencia: ${error.message}`, 'error');
  }
}

/* ============================================================
   UTILIDADES
   ============================================================ */

/**
 * Escapa caracteres HTML para prevenir XSS.
 * @param {string} str - Texto a escapar
 * @returns {string} - Texto seguro
 */
function escapeHTML(str) {
  if (!str) return '';
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
