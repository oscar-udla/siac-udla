/**
 * ============================================================
 * SIAC-ESTP — Dashboard (dashboard.js)
 * ============================================================
 * Lógica para la página principal: carga de estadísticas,
 * gráficos con Chart.js, y tablas de resumen.
 * ============================================================
 */

document.addEventListener('DOMContentLoaded', () => {
  // Mostrar la fecha actual en el header
  const dateEl = document.getElementById('current-date');
  if (dateEl) {
    const now = new Date();
    dateEl.textContent = now.toLocaleDateString('es-CL', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  }

  // Cargar datos del dashboard
  loadDashboard();
});

/**
 * Carga todos los datos del dashboard desde la API.
 */
async function loadDashboard() {
  try {
    const data = await fetchAPI('/api/dashboard/resumen');
    renderStats(data);
    renderChartPlanesEstado(data);
    renderChartPersistencia(data);
    renderChartEvidenciasCNA(data);
    renderPlanesAtrasados(data);
    renderProgresionAcademica(data);
  } catch (error) {
    console.error('Error cargando dashboard:', error);
    showAlert('No se pudieron cargar los datos del dashboard.', 'error');

    // Cargar datos de demostración si falla la API
    loadDemoData();
  }
}

/**
 * Datos de demostración para cuando la API no está disponible.
 */
function loadDemoData() {
  const demoData = {
    totalPlanes: 24,
    planesCerrados: 67,
    planesAtrasados: 5,
    totalEvidencias: 142,
    planesPorEstado: {
      Abierta: 4,
      'En Proceso': 12,
      Cerrada: 8,
    },
    persistencia: {
      persistieron: 78,
      noPersistieron: 22,
    },
    evidenciasPorCriterio: {
      'Propósitos Institucionales': 38,
      'Gestión Estratégica': 45,
      'Docencia y Resultados': 35,
      'Vinculación con el Medio': 24,
    },
    planesAtrasadosLista: [
      { id: 3, titulo: 'Mejorar tasa retención Ing. Civil', responsable: 'María González', fecha_limite: '2026-06-15', estado: 'En Proceso', criticidad: 'Alta' },
      { id: 7, titulo: 'Actualizar mallas curriculares', responsable: 'Carlos Muñoz', fecha_limite: '2026-06-20', estado: 'Abierta', criticidad: 'Media' },
      { id: 11, titulo: 'Implementar sistema de seguimiento egresados', responsable: 'Ana Silva', fecha_limite: '2026-05-30', estado: 'En Proceso', criticidad: 'Alta' },
      { id: 15, titulo: 'Revisión de procesos de evaluación docente', responsable: 'Pedro Torres', fecha_limite: '2026-06-01', estado: 'Abierta', criticidad: 'Crítica' },
      { id: 19, titulo: 'Plan de vinculación con empresas', responsable: 'Laura Díaz', fecha_limite: '2026-06-25', estado: 'Abierta', criticidad: 'Media' },
    ],
    progresionAcademica: [
      { carrera: 'Ing. Civil Industrial', matricula: 320, aprobacion: 82, retencion: 88, titulacion: 71 },
      { carrera: 'Ing. Informática', matricula: 280, aprobacion: 78, retencion: 85, titulacion: 65 },
      { carrera: 'Construcción Civil', matricula: 150, aprobacion: 85, retencion: 90, titulacion: 76 },
      { carrera: 'Técnico en Enfermería', matricula: 200, aprobacion: 91, retencion: 93, titulacion: 84 },
      { carrera: 'Administración de Empresas', matricula: 240, aprobacion: 80, retencion: 86, titulacion: 68 },
    ],
  };

  renderStats(demoData);
  renderChartPlanesEstado(demoData);
  renderChartPersistencia(demoData);
  renderChartEvidenciasCNA(demoData);
  renderPlanesAtrasados(demoData);
  renderProgresionAcademica(demoData);
}

/**
 * Renderiza las tarjetas de estadísticas con animación de contador.
 */
function renderStats(data) {
  const totalPlanesEl = document.getElementById('stat-total-planes');
  const planesCerradosEl = document.getElementById('stat-planes-cerrados');
  const planesAtrasadosEl = document.getElementById('stat-planes-atrasados');
  const totalEvidenciasEl = document.getElementById('stat-total-evidencias');

  if (totalPlanesEl) animateCounter(totalPlanesEl, data.totalPlanes || 0);
  if (planesCerradosEl) animateCounter(planesCerradosEl, data.planesCerrados || 0, '%');
  if (planesAtrasadosEl) animateCounter(planesAtrasadosEl, data.planesAtrasados || 0);
  if (totalEvidenciasEl) animateCounter(totalEvidenciasEl, data.totalEvidencias || 0);
}

/**
 * Gráfico de barras: Planes por Estado.
 */
function renderChartPlanesEstado(data) {
  const canvas = document.getElementById('chart-planes-estado');
  if (!canvas || typeof Chart === 'undefined') return;

  const estados = data.planesPorEstado || {};
  const labels = Object.keys(estados);
  const values = Object.values(estados);

  // Colores por estado
  const colorMap = {
    Abierta: '#2563eb',
    'En Proceso': '#f59e0b',
    Cerrada: '#10b981',
  };

  const bgColors = labels.map((l) => colorMap[l] || '#94a3b8');

  new Chart(canvas, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: 'Cantidad de Planes',
          data: values,
          backgroundColor: bgColors,
          borderRadius: 8,
          borderSkipped: false,
          maxBarThickness: 60,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#0f172a',
          titleFont: { family: 'Inter', size: 13 },
          bodyFont: { family: 'Inter', size: 12 },
          cornerRadius: 8,
          padding: 12,
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { font: { family: 'Inter', size: 12, weight: '500' }, color: '#64748b' },
        },
        y: {
          beginAtZero: true,
          grid: { color: 'rgba(0,0,0,.04)' },
          ticks: {
            font: { family: 'Inter', size: 11 },
            color: '#94a3b8',
            stepSize: 1,
          },
        },
      },
      animation: {
        duration: 800,
        easing: 'easeOutQuart',
      },
    },
  });
}

/**
 * Gráfico doughnut: Persistencia de primer año.
 */
function renderChartPersistencia(data) {
  const canvas = document.getElementById('chart-persistencia');
  if (!canvas || typeof Chart === 'undefined') return;

  const pers = data.persistencia || { persistieron: 75, noPersistieron: 25 };

  new Chart(canvas, {
    type: 'doughnut',
    data: {
      labels: ['Persistieron', 'No Persistieron'],
      datasets: [
        {
          data: [pers.persistieron, pers.noPersistieron],
          backgroundColor: ['#2563eb', '#e2e8f0'],
          hoverBackgroundColor: ['#1d4ed8', '#cbd5e1'],
          borderWidth: 0,
          spacing: 2,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '68%',
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            font: { family: 'Inter', size: 12, weight: '500' },
            color: '#475569',
            padding: 20,
            usePointStyle: true,
            pointStyleWidth: 10,
          },
        },
        tooltip: {
          backgroundColor: '#0f172a',
          titleFont: { family: 'Inter', size: 13 },
          bodyFont: { family: 'Inter', size: 12 },
          cornerRadius: 8,
          padding: 12,
          callbacks: {
            label: function (ctx) {
              return `${ctx.label}: ${ctx.raw}%`;
            },
          },
        },
      },
      animation: {
        animateRotate: true,
        duration: 1000,
        easing: 'easeOutQuart',
      },
    },
  });
}

/**
 * Gráfico de barras horizontales: Evidencias por criterio CNA.
 */
function renderChartEvidenciasCNA(data) {
  const canvas = document.getElementById('chart-evidencias-cna');
  if (!canvas || typeof Chart === 'undefined') return;

  const criterios = data.evidenciasPorCriterio || {};
  const labels = Object.keys(criterios);
  const values = Object.values(criterios);

  const colors = ['#2563eb', '#06b6d4', '#10b981', '#f59e0b'];

  new Chart(canvas, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: 'Evidencias',
          data: values,
          backgroundColor: colors.slice(0, labels.length),
          borderRadius: 6,
          borderSkipped: false,
          maxBarThickness: 28,
        },
      ],
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#0f172a',
          titleFont: { family: 'Inter', size: 13 },
          bodyFont: { family: 'Inter', size: 12 },
          cornerRadius: 8,
          padding: 12,
        },
      },
      scales: {
        x: {
          beginAtZero: true,
          grid: { color: 'rgba(0,0,0,.04)' },
          ticks: { font: { family: 'Inter', size: 11 }, color: '#94a3b8' },
        },
        y: {
          grid: { display: false },
          ticks: { font: { family: 'Inter', size: 12, weight: '500' }, color: '#475569' },
        },
      },
      animation: {
        duration: 900,
        easing: 'easeOutQuart',
      },
    },
  });
}

/**
 * Renderiza la tabla de planes atrasados con alertas de criticidad.
 */
function renderPlanesAtrasados(data) {
  const tbody = document.getElementById('table-atrasados');
  if (!tbody) return;

  const planes = data.planesAtrasadosLista || [];

  if (planes.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="table-empty">🎉 No hay planes atrasados</td></tr>';
    return;
  }

  tbody.innerHTML = planes
    .map((plan) => {
      // Clase de criticidad
      const critClass =
        plan.criticidad === 'Crítica' || plan.criticidad === 'Alta'
          ? 'badge badge--danger'
          : 'badge badge--en-proceso';

      return `
        <tr class="row--alert">
          <td><strong>#${plan.id}</strong></td>
          <td>${plan.titulo}</td>
          <td>${plan.responsable}</td>
          <td>${formatDate(plan.fecha_limite)}</td>
          <td><span class="${getStatusBadgeClass(plan.estado)}">${plan.estado}</span></td>
          <td><span class="${critClass}">${plan.criticidad}</span></td>
        </tr>
      `;
    })
    .join('');
}

/**
 * Renderiza la tabla de progresión académica por carrera.
 */
function renderProgresionAcademica(data) {
  const tbody = document.getElementById('table-progresion');
  if (!tbody) return;

  const carreras = data.progresionAcademica || [];

  if (carreras.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" class="table-empty">No hay datos de progresión</td></tr>';
    return;
  }

  tbody.innerHTML = carreras
    .map((c) => {
      // Color condicional para métricas bajas
      const aprobColor = c.aprobacion < 75 ? 'color: var(--color-danger); font-weight: 700;' : '';
      const retColor = c.retencion < 80 ? 'color: var(--color-warning); font-weight: 700;' : '';
      const titColor = c.titulacion < 60 ? 'color: var(--color-danger); font-weight: 700;' : '';

      return `
        <tr>
          <td><strong>${c.carrera}</strong></td>
          <td>${c.matricula}</td>
          <td style="${aprobColor}">${c.aprobacion}%</td>
          <td style="${retColor}">${c.retencion}%</td>
          <td style="${titColor}">${c.titulacion}%</td>
        </tr>
      `;
    })
    .join('');
}
