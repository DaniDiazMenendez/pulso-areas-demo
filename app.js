import { cases, operationCases, statusLabels, requestLabels, architecture, newState, switchRole, canViewCase, readWithAI, confirmReview, requestAccess, decideRequest, completeOperation } from './model.js';

let state = newState();
let currentCase = cases[0].id;
let architectureStep = architecture[0].id;
let notice = '';
const titles = { inicio: 'Panel general', personas: 'Personas', operaciones: 'Operaciones', accesos: 'Acceso de TI', actividad: 'Actividad', arquitectura: 'Arquitectura' };
const view = document.querySelector('#view');
const profile = document.querySelector('#profile-select');
const escapeHTML = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const badge = (text, tone = 'neutral') => `<span class="badge ${tone}">${escapeHTML(text)}</span>`;
const statusBadge = status => badge(statusLabels[status], status === 'completed' ? 'green' : status === 'review' ? 'blue' : 'amber');
const requestBadge = status => badge(requestLabels[status], status === 'approved' ? 'green' : status === 'pending' ? 'amber' : 'neutral');
const button = (text, action, attrs = '', kind = 'secondary') => `<button type="button" class="button ${kind}" data-action="${action}" ${attrs}>${text}</button>`;
const navigate = name => { location.hash = name; if (location.hash === `#${name}`) render(); };
const empty = text => `<div class="empty">${escapeHTML(text)}</div>`;
const pageIntro = (eyebrow, title, description, actions = '') => `<div class="page-intro"><div><p class="eyebrow">${eyebrow}</p><h1>${title}</h1><p>${description}</p></div>${actions}</div>`;
const metric = (label, number, detail, icon, tone) => `<div class="metric"><div class="metric-top"><span class="metric-icon ${tone}">${icon}</span><span>${label}</span></div><strong>${number}</strong><small>${detail}</small></div>`;
const sectionHead = (title, subtitle, action = '') => `<div class="section-head"><div><h2>${title}</h2>${subtitle ? `<p>${subtitle}</p>` : ''}</div>${action}</div>`;
const actorName = () => state.role === 'personas' ? 'Equipo de Personas' : 'Equipo de TI';
const caseName = item => `${item.id} · ${item.subject}`;
const pendingRequests = () => state.requests.filter(item => item.status === 'pending').length;
const reviewedCount = () => Object.values(state.caseStates).filter(value => value === 'completed').length;
const eventsList = (limit = 10) => state.events.slice(0, limit).map(event => `<li class="event-row"><span class="event-icon" aria-hidden="true">◷</span><div><strong>${escapeHTML(event.action)}</strong><p>${escapeHTML(event.actor)} · ${escapeHTML(event.subject)}</p></div><span class="event-order">Simulado</span></li>`).join('');
const openCase = item => button('Abrir caso <span aria-hidden="true">→</span>', 'open-case', `data-id="${item.id}"`, 'link-button');

function dashboard() {
  const queue = state.role === 'personas'
    ? cases.map(item => `<div class="list-row"><span class="case-icon" aria-hidden="true">${item.type === 'Desempeño' ? '◈' : '▤'}</span><div class="grow"><strong>${item.subject}</strong><p>${item.id} · ${item.person}</p></div>${statusBadge(state.caseStates[item.id])}${openCase(item)}</div>`).join('')
    : `<div class="access-callout"><span class="large-icon" aria-hidden="true">♧</span><div><strong>Acceso excepcional a Personas</strong><p>Solicitá acceso a un caso ficticio. Personas revisa la solicitud y puede revocarla.</p>${button('Ir a solicitudes →', 'navigate', 'data-view="accesos"', 'primary')}</div></div>`;
  return `${pageIntro('TU ESPACIO DE TRABAJO', 'Buen día, ' + (state.role === 'personas' ? 'equipo de Personas' : 'equipo de TI'), 'Una vista de los procesos y actividades de tu organización.')}
    <div class="metrics">
      ${metric('Casos de Personas', cases.length, 'Ejemplos ficticios', '♙', 'sky')}
      ${metric('Pendientes de revisión', Object.values(state.caseStates).filter(v => v !== 'completed').length, 'En el módulo de Personas', '◷', 'sand')}
      ${metric('Casos revisados', reviewedCount(), 'Con validación humana', '✓', 'mint')}
      ${metric('Solicitudes de TI', pendingRequests(), 'Pendientes de decisión', '♧', 'violet')}
    </div>
    <div class="dashboard-grid">
      <section class="panel queue-panel">${sectionHead(state.role === 'personas' ? 'Trabajo de Personas' : 'Gestión de accesos', state.role === 'personas' ? 'Casos ficticios que requieren atención' : 'Flujo ilustrativo de acceso puntual', button(state.role === 'personas' ? 'Ver módulo →' : 'Ver solicitudes →', 'navigate', `data-view="${state.role === 'personas' ? 'personas' : 'accesos'}"`, 'link-button'))}${queue}</section>
      <section class="panel activity-panel">${sectionHead('Actividad reciente', 'Movimientos de esta sesión', button('Ver todo →', 'navigate', 'data-view="actividad"', 'link-button'))}<ul class="event-list">${eventsList(4)}</ul></section>
      <section class="panel module-panel">${sectionHead('Módulos por área', 'Ejemplos para explorar')}<div class="module-cards"><button class="module-card people-card" data-action="navigate" data-view="personas"><span class="module-icon">♙</span><span><strong>Personas</strong><small>Información confidencial y revisión asistida</small></span><b>→</b></button><button class="module-card ops-card" data-action="navigate" data-view="operaciones"><span class="module-icon">▤</span><span><strong>Operaciones</strong><small>Seguimiento de actividades de ejemplo</small></span><b>→</b></button></div></section>
      <section class="panel insight-panel"><div class="insight-symbol">✦</div><div><span class="eyebrow">LECTURA ASISTIDA</span><h2>De la información a la acción</h2><p>Explorá cómo una lectura simulada puede ayudar a preparar un caso para revisión humana.</p>${button('Explorar Personas →', 'navigate', 'data-view="personas"', 'link-button')}</div></section>
    </div>`;
}

function caseDetail(item) {
  const status = state.caseStates[item.id];
  if (!canViewCase(state, item.id)) return `<div class="locked"><div class="locked-icon">♧</div><h3>Acceso no disponible</h3><p>El perfil de TI necesita una solicitud aprobada para ver este caso ficticio. La aprobación se limita al caso seleccionado en esta simulación.</p>${button('Solicitar acceso', 'navigate', 'data-view="accesos"', 'primary')}</div>`;
  const ai = status === 'pending'
    ? `<div class="ai-ready"><div><strong>Preparar lectura del caso</strong><p>Generá un ejemplo predefinido de los campos y un resumen para revisar.</p></div>${state.role === 'personas' ? button('✦ Simular lectura', 'read-ai', `data-id="${item.id}"`, 'primary') : badge('Solo lectura', 'blue')}</div>`
    : `<div class="ai-result"><div class="result-title"><span>✦</span><div><strong>Resultado de lectura simulada</strong><p>Contenido predefinido · no generado por IA</p></div>${badge(status === 'completed' ? 'Revisado' : 'Requiere revisión', status === 'completed' ? 'green' : 'amber')}</div><div class="field-grid">${item.fields.map(([label, value]) => `<div><span>${label}</span><strong>${value}</strong></div>`).join('')}</div><div class="summary"><strong>Síntesis de ejemplo</strong><p>${item.summary}</p></div>${status === 'review' && state.role === 'personas' ? `<label class="check-row"><input type="checkbox" id="review-confirm"> Revisé el contenido y confirmo la revisión de este ejemplo.</label>${button('Confirmar revisión', 'confirm-review', `data-id="${item.id}"`, 'primary')}` : ''}</div>`;
  return `<div class="detail-title"><div><p class="eyebrow">${item.id} · ${item.type.toUpperCase()}</p><h2>${item.subject}</h2><p>${item.person} · Ejemplo ficticio</p></div>${statusBadge(status)}</div><div class="source-box"><div class="source-icon">▤</div><div><strong>Información del caso</strong><p>${item.source}</p></div>${badge(item.sensitivity, 'neutral')}</div><div class="detail-section">${sectionHead('Lectura asistida', 'Una ayuda para revisar, no para tomar decisiones automáticamente')}${ai}</div>`;
}
function people() {
  const selected = cases.find(item => item.id === currentCase);
  return `${pageIntro('MÓDULO DE ÁREA', 'Personas', 'Gestioná casos ficticios de información sensible y revisá una lectura asistida.', badge('Confidencial · Simulado', 'blue'))}
    <div class="module-heading"><div><span class="module-icon">♙</span><span><strong>Espacio de Personas</strong><small>Remuneraciones, desempeño y solicitudes</small></span></div><span>Perfil: ${actorName()}</span></div>
    <div class="people-layout"><section class="panel cases-panel">${sectionHead('Casos', `${cases.length} ejemplos ficticios`)}<div class="case-list">${cases.map(item => `<button class="case-select ${item.id === currentCase ? 'selected' : ''}" data-action="select-case" data-id="${item.id}" ${item.id === currentCase ? 'aria-current="true"' : ''}><span class="case-icon">${item.type === 'Desempeño' ? '◈' : '▤'}</span><span class="grow"><strong>${item.subject}</strong><small>${item.id} · ${item.type}</small></span><span class="case-arrow">›</span></button>`).join('')}</div></section><section class="panel detail-panel">${caseDetail(selected)}</section></div>`;
}
function operations() {
  return `${pageIntro('MÓDULO DE ÁREA', 'Operaciones', 'Un ejemplo de cómo otras áreas podrían organizar su trabajo, independiente de Personas.', badge('Módulo ilustrativo', 'blue'))}
    <div class="metrics three">${metric('Actividades', operationCases.length, 'Ejemplos de procesos', '▤', 'sky')}${metric('Pendientes', Object.values(state.operationStates).filter(v => v === 'pending').length, 'Por completar', '◷', 'sand')}${metric('Completadas', Object.values(state.operationStates).filter(v => v === 'completed').length, 'En esta sesión', '✓', 'mint')}</div>
    <section class="panel">${sectionHead('Seguimiento de actividades', 'Contenido ilustrativo; no representa procesos definidos por el cliente')}${operationCases.map(item => `<div class="list-row operation-row"><span class="case-icon">▤</span><div class="grow"><strong>${item.title}</strong><p>${item.id} · ${item.detail}</p></div>${state.operationStates[item.id] === 'completed' ? badge('Completada', 'green') : badge('Pendiente', 'amber')}${state.operationStates[item.id] === 'pending' ? button('Completar', 'complete-operation', `data-id="${item.id}"`) : ''}</div>`).join('')}</section>`;
}
function access() {
  const form = state.role === 'it' ? `<section class="panel request-form">${sectionHead('Nueva solicitud', 'Seleccioná únicamente el caso ficticio necesario')}<form id="request-form"><div class="form-grid"><label>Caso<select name="caseId">${cases.map(item => `<option value="${item.id}">${caseName(item)}</option>`).join('')}</select></label><label>Motivo<select name="reason"><option value="">Seleccionar motivo</option><option>Soporte de incidencia</option><option>Validación técnica</option></select></label></div><p class="form-note">La solicitud es ficticia. No ingreses información real. La aprobación no establece un permiso real ni una caducidad automática.</p><button class="button primary" type="submit">Enviar solicitud simulada</button></form></section>`
    : `<div class="guidance"><span>♧</span><div><strong>Decisión del equipo de Personas</strong><p>Revisá el caso y el motivo de cada solicitud. Una aprobación de la demo permite a TI ver solo ese ejemplo; podés revocarla aquí.</p></div></div>`;
  const requests = state.requests.length ? state.requests.map(request => {
    const item = cases.find(c => c.id === request.caseId);
    const actions = state.role === 'personas' && request.status === 'pending'
      ? `${button('Rechazar', 'decide', `data-id="${request.id}" data-decision="denied"`)} ${button('Aprobar', 'decide', `data-id="${request.id}" data-decision="approved"`, 'primary')}`
      : state.role === 'personas' && request.status === 'approved' ? button('Revocar', 'decide', `data-id="${request.id}" data-decision="revoked"`) : state.role === 'it' && request.status === 'approved' ? button('Abrir caso →', 'open-case', `data-id="${item.id}"`, 'link-button') : '';
    return `<article class="request-row"><div class="request-main"><div><strong>${request.id} · ${item.subject}</strong><p>${item.id} · ${escapeHTML(request.reason)}</p></div>${requestBadge(request.status)}</div><div class="request-actions">${actions}</div></article>`;
  }).join('') : empty('Todavía no hay solicitudes. Cambiá al perfil de TI para crear una solicitud ficticia.');
  return `${pageIntro('ACCESO EXCEPCIONAL', 'Acceso de TI', 'Simulá el pedido, la aprobación y la revocación de acceso a un caso concreto.', badge('Flujo simulado', 'blue'))}
    ${form}<section class="panel requests-panel">${sectionHead('Solicitudes', 'Historial de esta sesión · el acceso aprobado no tiene vencimiento automático en la demo')}${requests}</section>`;
}
function activity() {
  return `${pageIntro('TRAZABILIDAD', 'Actividad', 'Registro ilustrativo de las acciones realizadas durante esta sesión.', badge('Solo esta sesión', 'blue'))}
    <section class="panel">${sectionHead('Registro de actividad', 'No es una auditoría real; se pierde al reiniciar o recargar la página')}<ul class="event-list full-events">${eventsList(state.events.length)}</ul></section>`;
}
function architectureView() {
  const selected = architecture.find(step => step.id === architectureStep);
  return `${pageIntro('DISEÑO DE REFERENCIA', 'Arquitectura', 'Una propuesta para una aplicación modular con un dominio separado para Personas.', badge('Propuesta · No desplegada', 'blue'))}
    <div class="architecture-banner"><span>◇</span><div><strong>El navegador nunca debe decidir los permisos</strong><p>La autorización se implementaría en el backend. El aislamiento de datos, claves y privilegios requiere diseño y validación específicos.</p></div></div>
    <section class="panel architecture-panel">${sectionHead('Recorrido de la información', 'Las flechas ilustran las comunicaciones previstas; los controles operan de forma transversal')}
      <div class="architecture-map" aria-label="Flujo propuesto"><div><span>Web del cliente</span><b>→</b><span>API y autorización</span><b>→</b><span>Datos de Personas</span></div><div><span>API autorizada</span><b>↔</b><span>Lectura IA, cuando corresponda</span></div><p>Identidad, claves y auditoría acompañan el recorrido; no son pasos consecutivos.</p></div>
      <p class="component-prompt">Seleccioná un componente para conocer su función</p>
      <div class="flow" aria-label="Componentes de la arquitectura">${architecture.map((step, index) => `<button class="flow-step ${step.id === architectureStep ? 'selected' : ''}" data-action="architecture-step" data-id="${step.id}" aria-pressed="${step.id === architectureStep}"><span class="step-number">0${index + 1}</span><strong>${step.name}</strong><small>${step.service}</small><span class="step-link">Ver detalle →</span></button>`).join('')}</div>
      <div class="architecture-detail"><div><span class="eyebrow">COMPONENTE SELECCIONADO</span><h2>${selected.name}</h2><span class="service-name">${selected.service}</span></div><p>${selected.detail}</p></div>
    </section>
    <div class="architecture-grid"><section class="panel">${sectionHead('Acceso excepcional de TI', 'Un flujo propuesto, no implementado')}<ol class="steps"><li><b>1</b><span><strong>Solicitar</strong> TI declara motivo y alcance.</span></li><li><b>2</b><span><strong>Autorizar</strong> Personas o el responsable designado aprueba.</span></li><li><b>3</b><span><strong>Acceder</strong> Permiso mínimo y temporal, con revocación.</span></li><li><b>4</b><span><strong>Auditar</strong> Se registran accesos y acciones sin contenido sensible.</span></li></ol></section><section class="panel">${sectionHead('Para llevarlo a producción', 'Decisiones antes de implementar')}<ul class="production-list"><li>Definir clasificación de datos, roles y responsables.</li><li>Diseñar cifrado, custodia de claves y segregación de funciones.</li><li>Validar procesamiento de IA, privacidad, residencia y retención.</li><li>Probar acceso excepcional, auditoría, copias y recuperación.</li></ul></section></div>
    <p class="footnote">Esta página es pública y estática: no hay infraestructura, controles de seguridad ni servicios de IA conectados.</p>`;
}

function render() {
  const page = location.hash.slice(1) || 'inicio';
  const active = Object.hasOwn(titles, page) ? page : 'inicio';
  document.querySelectorAll('[data-nav]').forEach(item => {
    const selected = item.dataset.nav === active;
    item.classList.toggle('active', selected);
    if (item.tagName === 'BUTTON') selected ? item.setAttribute('aria-current', 'page') : item.removeAttribute('aria-current');
  });
  document.querySelector('#breadcrumb').textContent = titles[active];
  document.querySelector('#header-title').textContent = titles[active];
  document.title = `${titles[active]} · Pulso`;
  profile.value = state.role;
  const count = document.querySelector('#nav-requests');
  count.hidden = !pendingRequests();
  count.textContent = pendingRequests();
  const pages = { inicio: dashboard, personas: people, operaciones: operations, accesos: access, actividad: activity, arquitectura: architectureView };
  view.innerHTML = `${notice ? `<div class="message" role="status">${escapeHTML(notice)}</div>` : ''}${pages[active]()}`;
}
function act(callback) {
  try { state = callback(); notice = ''; } catch (error) { notice = error.message; }
  render();
}
document.addEventListener('click', event => {
  const target = event.target.closest('[data-nav], [data-action], #reset');
  if (!target) return;
  if (target.dataset.nav) { event.preventDefault(); notice = ''; navigate(target.dataset.nav); return; }
  if (target.id === 'reset') { state = newState(); currentCase = cases[0].id; architectureStep = architecture[0].id; notice = 'Demo reiniciada.'; navigate('inicio'); return; }
  const { action, id, decision } = target.dataset;
  if (action === 'navigate') { notice = ''; navigate(target.dataset.view); }
  if (action === 'open-case') { currentCase = id; notice = ''; navigate('personas'); }
  if (action === 'select-case') { currentCase = id; notice = ''; render(); }
  if (action === 'architecture-step') { architectureStep = id; render(); }
  if (action === 'read-ai') act(() => readWithAI(state, id));
  if (action === 'confirm-review') act(() => confirmReview(state, id, document.querySelector('#review-confirm').checked));
  if (action === 'decide') act(() => decideRequest(state, id, decision));
  if (action === 'complete-operation') act(() => completeOperation(state, id));
});
document.addEventListener('submit', event => {
  if (event.target.id !== 'request-form') return;
  event.preventDefault();
  const data = new FormData(event.target);
  act(() => requestAccess(state, data.get('caseId'), data.get('reason')));
});
profile.addEventListener('change', () => { state = switchRole(state, profile.value); notice = ''; render(); });
window.addEventListener('hashchange', render);
render();
