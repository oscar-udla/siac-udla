/**
 * ============================================================
 * SIAC-ESTP — Planes de Mejora (planes.js)
 * ============================================================
 * Lógica CRUD para planes de mejora y acciones correctivas.
 * Incluye: creación, listado, detalle, cambio de estado,
 * eliminación, y gestión de acciones correctivas.
 * ============================================================
 */

// ── Estado del módulo ───────────────────────────────────────
let currentPlanId = null;        // ID del plan seleccionado para detalle/edición
let currentEstadoPlanId = null;  // ID del plan al que se le cambia el estado

document.addEventListener('DOMContentLoaded', () => {
  loadPlanes();
  loadUsuarios();
  setupModalEvents();
  setupFormEvents();
  setupDetailEvents();
});

/* ============================================================
   CARGA DE DATOS
   ============================================================ */

/**
 * Carga y muestra todos los planes de mejora.
 */
async function loadPlanes() {
  const tbody = document.getElementById('table-planes');
  if (!tbody) return;

  try {
    const planes = await fetchAPI('/api/planes');
    renderPlanesTable(planes);
  } catch (error) {
    showAlert('Error al cargar los planes de mejora.', 'error');
    tbody.innerHTML = '<tr><td colspan="6" class="table-empty">Error al cargar datos</td></tr>';
  }
}

/**
 * Carga la lista de usuarios para el select de responsable.
 */
async function loadUsuarios() {
  const select = document.getElementById('plan-responsable');
  if (!select) return;

  try {
    const usuarios = await fetchAPI('/api/usuarios');
    select.innerHTML = '<option value="">Seleccione un responsable…</option>';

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
   RENDERIZADO DE TABLA DE PLANES
   ============================================================ */

/**
 * Renderiza la tabla de planes de mejora.
 * @param {Array} planes - Lista de planes
 */
function renderPlanesTable(planes) {
  const tbody = document.getElementById('table-planes');
  if (!tbody) return;

  if (!Array.isArray(planes) || planes.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="table-empty">No hay planes de mejora registrados</td></tr>';
    return;
  }

  tbody.innerHTML = planes
    .map((plan) => {
      const responsableNombre = plan.responsable_nombre || plan.responsable || '—';
      return `
        <tr>
          <td><strong>#${plan.id}</strong></td>
          <td>${escapeHTML(plan.titulo)}</td>
          <td>${escapeHTML(responsableNombre)}</td>
          <td>${formatDate(plan.fecha_limite)}</td>
          <td><span class="${getStatusBadgeClass(plan.estado)}">${plan.estado}</span></td>
          <td>
            <div class="flex gap-2">
              <button class="btn btn--outline btn--sm" onclick="viewPlanDetail(${plan.id})">
                👁 Ver
              </button>
              <button class="btn btn--ghost btn--sm" onclick="openEstadoModal(${plan.id}, '${plan.estado}')">
                ✏️ Estado
              </button>
              <button class="btn btn--ghost btn--sm" style="color: var(--color-danger);" onclick="deletePlan(${plan.id})">
                🗑
              </button>
            </div>
          </td>
        </tr>
      `;
    })
    .join('');
}

/* ============================================================
   MODAL — Nuevo Plan
   ============================================================ */

/**
 * Configura eventos para abrir/cerrar el modal de plan.
 */
function setupModalEvents() {
  const btnNuevo = document.getElementById('btn-nuevo-plan');
  const modal = document.getElementById('modal-plan');
  const btnClose = document.getElementById('modal-plan-close');
  const btnCancel = document.getElementById('modal-plan-cancel');

  if (btnNuevo) {
    btnNuevo.addEventListener('click', () => {
      resetPlanForm();
      openModal('modal-plan');
    });
  }

  if (btnClose) btnClose.addEventListener('click', () => closeModal('modal-plan'));
  if (btnCancel) btnCancel.addEventListener('click', () => closeModal('modal-plan'));

  // Cerrar modal al hacer clic en el overlay
  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal('modal-plan');
    });
  }

  // Modal de estado
  const modalEstado = document.getElementById('modal-estado');
  const btnEstadoClose = document.getElementById('modal-estado-close');
  const btnEstadoCancel = document.getElementById('modal-estado-cancel');
  const btnEstadoSave = document.getElementById('modal-estado-save');

  if (btnEstadoClose) btnEstadoClose.addEventListener('click', () => closeModal('modal-estado'));
  if (btnEstadoCancel) btnEstadoCancel.addEventListener('click', () => closeModal('modal-estado'));
  if (btnEstadoSave) btnEstadoSave.addEventListener('click', () => saveEstadoChange());

  if (modalEstado) {
    modalEstado.addEventListener('click', (e) => {
      if (e.target === modalEstado) closeModal('modal-estado');
    });
  }
}

/**
 * Abre un modal por su ID.
 */
function openModal(modalId) {
  const overlay = document.getElementById(modalId);
  if (overlay) overlay.classList.add('active');
}

/**
 * Cierra un modal por su ID.
 */
function closeModal(modalId) {
  const overlay = document.getElementById(modalId);
  if (overlay) overlay.classList.remove('active');
}

/**
 * Resetea el formulario del plan para creación nueva.
 */
function resetPlanForm() {
  const form = document.getElementById('form-plan');
  if (form) form.reset();

  // Quitar errores visuales
  document.querySelectorAll('#form-plan .form-control').forEach((el) => {
    el.classList.remove('form-control--error');
  });

  document.getElementById('modal-plan-title').textContent = 'Nuevo Plan de Mejora';
}

/* ============================================================
   FORMULARIO — Crear Plan
   ============================================================ */

/**
 * Configura los eventos del formulario de creación/edición.
 */
function setupFormEvents() {
  const btnSave = document.getElementById('modal-plan-save');

  if (btnSave) {
    btnSave.addEventListener('click', async () => {
      await savePlan();
    });
  }
}

/**
 * Valida y guarda un nuevo plan de mejora.
 */
async function savePlan() {
  // Obtener valores del formulario
  const titulo = document.getElementById('plan-titulo');
  const descripcion = document.getElementById('plan-descripcion');
  const fechaLimite = document.getElementById('plan-fecha-limite');
  const responsable = document.getElementById('plan-responsable');
  const estado = document.getElementById('plan-estado');

  // Resetear errores
  [titulo, fechaLimite, responsable].forEach((el) => {
    el.classList.remove('form-control--error');
  });

  // Validación de campos requeridos
  let hasError = false;

  if (!titulo.value.trim()) {
    titulo.classList.add('form-control--error');
    hasError = true;
  }

  if (!fechaLimite.value) {
    fechaLimite.classList.add('form-control--error');
    hasError = true;
  }

  if (!responsable.value) {
    responsable.classList.add('form-control--error');
    hasError = true;
  }

  if (hasError) {
    showAlert('Por favor, complete todos los campos requeridos.', 'error');
    return;
  }

  // Construir el cuerpo de la petición
  const body = {
    titulo: titulo.value.trim(),
    descripcion: descripcion.value.trim(),
    fecha_limite: fechaLimite.value,
    responsable_id: parseInt(responsable.value),
    estado: estado.value,
  };

  try {
    await fetchAPI('/api/planes', {
      method: 'POST',
      body: JSON.stringify(body),
    });

    showAlert('Plan de mejora creado exitosamente.', 'success');
    closeModal('modal-plan');
    loadPlanes();
  } catch (error) {
    showAlert(`Error al crear el plan: ${error.message}`, 'error');
  }
}

/* ============================================================
   CAMBIO DE ESTADO
   ============================================================ */

/**
 * Abre el modal para cambiar el estado de un plan.
 * @param {number} planId - ID del plan
 * @param {string} currentEstado - Estado actual
 */
function openEstadoModal(planId, currentEstado) {
  currentEstadoPlanId = planId;
  const select = document.getElementById('edit-estado-select');
  if (select) select.value = currentEstado;
  openModal('modal-estado');
}

/**
 * Guarda el cambio de estado del plan.
 */
async function saveEstadoChange() {
  if (!currentEstadoPlanId) return;

  const nuevoEstado = document.getElementById('edit-estado-select').value;

  try {
    await fetchAPI(`/api/planes/${currentEstadoPlanId}/estado`, {
      method: 'PATCH',
      body: JSON.stringify({ estado: nuevoEstado }),
    });

    showAlert('Estado actualizado correctamente.', 'success');
    closeModal('modal-estado');
    currentEstadoPlanId = null;
    loadPlanes();

    // Si estamos viendo el detalle de este plan, recargar
    if (currentPlanId === currentEstadoPlanId) {
      viewPlanDetail(currentPlanId);
    }
  } catch (error) {
    showAlert(`Error al actualizar estado: ${error.message}`, 'error');
  }
}

/* ============================================================
   ELIMINAR PLAN
   ============================================================ */

/**
 * Elimina un plan de mejora después de confirmación.
 * @param {number} planId - ID del plan a eliminar
 */
async function deletePlan(planId) {
  const confirmed = confirm('¿Está seguro de que desea eliminar este plan de mejora? Esta acción no se puede deshacer.');
  if (!confirmed) return;

  try {
    await fetchAPI(`/api/planes/${planId}`, {
      method: 'DELETE',
    });

    showAlert('Plan eliminado correctamente.', 'success');
    loadPlanes();

    // Cerrar detalle si estaba viendo este plan
    if (currentPlanId === planId) {
      closePlanDetail();
    }
  } catch (error) {
    showAlert(`Error al eliminar el plan: ${error.message}`, 'error');
  }
}

/* ============================================================
   DETALLE DEL PLAN + ACCIONES CORRECTIVAS
   ============================================================ */

/**
 * Configura eventos para la sección de detalle.
 */
function setupDetailEvents() {
  const btnClose = document.getElementById('btn-close-detail');
  if (btnClose) {
    btnClose.addEventListener('click', closePlanDetail);
  }

  // Formulario de acción correctiva
  const formAccion = document.getElementById('form-accion');
  if (formAccion) {
    formAccion.addEventListener('submit', async (e) => {
      e.preventDefault();
      await addAccionCorrectiva();
    });
  }
}

/**
 * Carga y muestra el detalle de un plan específico.
 * @param {number} planId - ID del plan a visualizar
 */
async function viewPlanDetail(planId) {
  currentPlanId = planId;
  const section = document.getElementById('plan-detail-section');
  if (!section) return;

  section.classList.remove('hidden');

  // Scroll suave hacia el detalle
  section.scrollIntoView({ behavior: 'smooth', block: 'start' });

  try {
    const plan = await fetchAPI(`/api/planes/${planId}`);

    // Llenar datos del plan
    document.getElementById('detail-plan-titulo').textContent = plan.titulo || '';
    document.getElementById('detail-plan-desc').textContent = plan.descripcion || 'Sin descripción';
    document.getElementById('detail-plan-resp').textContent = plan.responsable_nombre || plan.responsable || '—';
    document.getElementById('detail-plan-fecha').textContent = formatDate(plan.fecha_limite);

    const estadoSpan = document.getElementById('detail-plan-estado');
    estadoSpan.innerHTML = `<span class="${getStatusBadgeClass(plan.estado)}">${plan.estado}</span>`;

    // Renderizar acciones correctivas
    renderAcciones(plan.acciones || []);
  } catch (error) {
    showAlert('Error al cargar el detalle del plan.', 'error');
  }
}

/**
 * Cierra la sección de detalle del plan.
 */
function closePlanDetail() {
  const section = document.getElementById('plan-detail-section');
  if (section) section.classList.add('hidden');
  currentPlanId = null;
}

/**
 * Renderiza la lista de acciones correctivas.
 * @param {Array} acciones - Lista de acciones
 */
function renderAcciones(acciones) {
  const container = document.getElementById('acciones-list');
  if (!container) return;

  if (!Array.isArray(acciones) || acciones.length === 0) {
    container.innerHTML = '<p class="text-muted text-sm">No hay acciones correctivas registradas.</p>';
    return;
  }

  container.innerHTML = acciones
    .map((accion) => {
      const estado = accion.estado || 'Pendiente';
      return `
        <div class="action-item">
          <div>
            <div class="action-item__desc">${escapeHTML(accion.descripcion)}</div>
            <div class="action-item__dates">
              📅 ${formatDate(accion.fecha_inicio)} — ${formatDate(accion.fecha_fin)}
            </div>
          </div>
          <div class="action-item__actions">
            <span class="${getStatusBadgeClass(estado)}">${estado}</span>
            <select class="form-control" style="width: auto; padding: 4px 28px 4px 8px; font-size: .78rem;"
              onchange="changeAccionEstado(${accion.id}, this.value)">
              <option value="Pendiente" ${estado === 'Pendiente' ? 'selected' : ''}>Pendiente</option>
              <option value="En Proceso" ${estado === 'En Proceso' ? 'selected' : ''}>En Proceso</option>
              <option value="Completada" ${estado === 'Completada' ? 'selected' : ''}>Completada</option>
            </select>
          </div>
        </div>
      `;
    })
    .join('');
}

/**
 * Agrega una nueva acción correctiva al plan actual.
 */
async function addAccionCorrectiva() {
  if (!currentPlanId) {
    showAlert('No se ha seleccionado un plan.', 'error');
    return;
  }

  const descEl = document.getElementById('accion-desc');
  const fechaInicioEl = document.getElementById('accion-fecha-inicio');
  const fechaFinEl = document.getElementById('accion-fecha-fin');

  // Resetear errores
  [descEl, fechaInicioEl, fechaFinEl].forEach((el) => {
    el.classList.remove('form-control--error');
  });

  // Validaciones
  let hasError = false;

  if (!descEl.value.trim()) {
    descEl.classList.add('form-control--error');
    hasError = true;
  }

  if (!fechaInicioEl.value) {
    fechaInicioEl.classList.add('form-control--error');
    hasError = true;
  }

  if (!fechaFinEl.value) {
    fechaFinEl.classList.add('form-control--error');
    hasError = true;
  }

  // Validar que fecha_fin >= fecha_inicio
  if (fechaInicioEl.value && fechaFinEl.value && fechaFinEl.value < fechaInicioEl.value) {
    fechaFinEl.classList.add('form-control--error');
    showAlert('La fecha de fin debe ser igual o posterior a la fecha de inicio.', 'error');
    return;
  }

  if (hasError) {
    showAlert('Complete todos los campos requeridos de la acción correctiva.', 'error');
    return;
  }

  const body = {
    descripcion: descEl.value.trim(),
    fecha_inicio: fechaInicioEl.value,
    fecha_fin: fechaFinEl.value,
  };

  try {
    await fetchAPI(`/api/planes/${currentPlanId}/acciones`, {
      method: 'POST',
      body: JSON.stringify(body),
    });

    showAlert('Acción correctiva agregada exitosamente.', 'success');

    // Limpiar formulario
    descEl.value = '';
    fechaInicioEl.value = '';
    fechaFinEl.value = '';

    // Recargar el detalle del plan
    viewPlanDetail(currentPlanId);

    // Simular notificación por email
    sendNotification(currentPlanId, body.descripcion);
  } catch (error) {
    showAlert(`Error al agregar la acción: ${error.message}`, 'error');
  }
}

/**
 * Cambia el estado de una acción correctiva.
 * @param {number} accionId - ID de la acción
 * @param {string} nuevoEstado - Nuevo estado
 */
async function changeAccionEstado(accionId, nuevoEstado) {
  try {
    await fetchAPI(`/api/planes/acciones/${accionId}/estado`, {
      method: 'PATCH',
      body: JSON.stringify({ estado: nuevoEstado }),
    });

    showAlert(`Estado de la acción actualizado a "${nuevoEstado}".`, 'success');

    // Recargar detalle
    if (currentPlanId) {
      viewPlanDetail(currentPlanId);
    }
  } catch (error) {
    showAlert(`Error al cambiar estado de la acción: ${error.message}`, 'error');
  }
}

/**
 * Envía una notificación simulada cuando se crea una acción correctiva.
 * @param {number} planId - ID del plan
 * @param {string} descripcion - Descripción de la acción
 */
async function sendNotification(planId, descripcion) {
  try {
    await fetchAPI('/api/notificaciones', {
      method: 'POST',
      body: JSON.stringify({
        tipo: 'email',
        asunto: `Nueva acción correctiva en Plan #${planId}`,
        mensaje: `Se ha creado una nueva acción correctiva: "${descripcion}". Por favor revise el plan para más detalles.`,
        plan_id: planId,
      }),
    });
    console.log('Notificación enviada (simulada).');
  } catch (error) {
    // No mostrar error al usuario, ya que es una notificación secundaria
    console.warn('No se pudo enviar la notificación:', error);
  }
}

/* ============================================================
   UTILIDADES
   ============================================================ */

/**
 * Escapa caracteres HTML para prevenir XSS.
 * @param {string} str - Texto a escapar
 * @returns {string} - Texto seguro para insertar en HTML
 */
function escapeHTML(str) {
  if (!str) return '';
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
