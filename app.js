import { cases, operationCases, statusLabels, requestLabels, architecture, newState, switchRole, canViewCase, readWithAI, confirmReview, requestAccess, decideRequest, readWorkWithAI, confirmWorkReview } from './model.js';

let state = newState();
let currentCase = cases[0].id;
let currentWork = { operaciones: 'OP-201', compras: 'CO-201' };
let architectureStep = architecture[0].id;
let notice = '';
const titles = { inicio: 'Panel general', personas: 'Personas', operaciones: 'Operaciones', compras: 'Compras', accesos: 'Acceso de TI', actividad: 'Actividad', arquitectura: 'Arquitectura' };
const view = document.querySelector('#view');
const profile = document.querySelector('#profile-select');
const escapeHTML = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const badge = (text, tone = 'neutral') => `<span class="badge ${tone}">${escapeHTML(text)}</span>`;
const statusBadge = status => badge(statusLabels[status], status === 'completed' ? 'green' : status === 'review' ? 'blue' : 'amber');
const requestBadge = status => badge(requestLabels[status], status === 'approved' ? 'green' : status === 'pending' ? 'amber' : 'neutral');
const button = (text, action, attrs = '', kind = 'secondary') => `<button type="button" class="button ${kind}" data-action="${action}" ${attrs}>${text}</button>`;
const navigate = name => { location.hash = name; if (location.hash === `#${name}`) render(); };
const empty = text => `<div class="empty">${escapeHTML(text)}</div>`;
const pageIntro = (eyebrow, title, description, actions = '') => `<div class="page-intro"><div><h1>${title}</h1><p>${description}</p></div>${actions}</div>`;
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
  return `${pageIntro('', 'Tu trabajo, organizado por área', 'Elegí un módulo y recorré un ejemplo de cómo simplificar un proceso manual con ayuda de IA.')}
    <section class="start-panel">
      <div class="start-heading"><div><h2>¿Por dónde querés empezar?</h2><p>Los módulos y procesos son ejemplos ficticios para explorar.</p></div><span class="simulation-chip">DEMO INTERACTIVA</span></div>
      <div class="area-grid">
        <button class="area-card" data-action="navigate" data-view="personas"><span class="area-icon people-icon">♙</span><strong>Personas</strong><small>Remuneraciones, desempeño e incorporaciones</small><span class="area-footer">Ver ${cases.length} casos <b>→</b></span></button>
        <button class="area-card" data-action="navigate" data-view="operaciones"><span class="area-icon operations-icon">▤</span><strong>Operaciones</strong><small>Coordinar solicitudes y seguimiento</small><span class="area-footer">Ver 2 ejemplos <b>→</b></span></button>
        <button class="area-card" data-action="navigate" data-view="compras"><span class="area-icon purchases-icon">▣</span><strong>Compras</strong><small>Revisar pedidos y cotizaciones</small><span class="area-footer">Ver 2 ejemplos <b>→</b></span></button>
      </div>
    </section>
    <div class="how-strip"><span class="how-icon">✦</span><div><strong>De una tarea manual a una revisión más simple</strong><p>Abrí un caso → simulá la lectura con IA → revisá y confirmá el resultado.</p></div>${button('Ver cómo interviene la IA →', 'navigate', 'data-view="arquitectura"', 'link-button')}</div>
    <div class="dashboard-grid">
      <section class="panel queue-panel">${sectionHead(state.role === 'personas' ? 'Continuar en Personas' : 'Gestión de accesos', state.role === 'personas' ? `${reviewedCount()} de ${cases.length} casos revisados en esta sesión` : 'Flujo ilustrativo de acceso puntual', button(state.role === 'personas' ? 'Ver módulo →' : 'Ver solicitudes →', 'navigate', `data-view="${state.role === 'personas' ? 'personas' : 'accesos'}"`, 'link-button'))}${queue}</section>
      <section class="panel activity-panel">${sectionHead('Actividad reciente', 'Movimientos de esta sesión', button('Ver todo →', 'navigate', 'data-view="actividad"', 'link-button'))}<ul class="event-list">${eventsList(4)}</ul></section>
    </div>`;
}

function caseDetail(item) {
  const status = state.caseStates[item.id];
  if (!canViewCase(state, item.id)) return `<div class="locked"><div class="locked-icon">♧</div><h3>Acceso no disponible</h3><p>El perfil de TI necesita una solicitud aprobada para ver este caso ficticio. La aprobación se limita al caso seleccionado en esta simulación.</p>${button('Solicitar acceso', 'navigate', 'data-view="accesos"', 'primary')}</div>`;
  const ai = status === 'pending'
    ? `<div class="ai-ready"><div><strong>¿Qué puede hacer la IA?</strong><p>Leer la información, organizar los datos y señalar qué falta para continuar.</p><small>La respuesta de esta demo está predefinida.</small></div>${state.role === 'personas' ? button('✦ Simular lectura con IA', 'read-ai', `data-id="${item.id}"`, 'primary') : badge('Solo lectura', 'blue')}</div>`
    : `<div class="ai-result"><div class="result-title"><span>✦</span><div><strong>Lectura de ejemplo</strong><p>Respuesta predefinida · IA no conectada</p></div>${badge(status === 'completed' ? 'Revisado' : 'Requiere revisión', status === 'completed' ? 'green' : 'amber')}</div><div class="field-grid">${item.fields.map(([label, value]) => `<div><span>${label}</span><strong>${value}</strong></div>`).join('')}</div><div class="summary"><strong>Resumen</strong><p>${item.summary}</p><strong class="next-label">Para continuar</strong><p>${item.nextStep}</p></div>${status === 'review' && state.role === 'personas' ? `<label class="check-row"><input type="checkbox" id="review-confirm"> Revisé el resultado. Entiendo que esta acción no modifica datos reales.</label>${button('Confirmar revisión', 'confirm-review', `data-id="${item.id}"`, 'primary')}` : ''}${status === 'completed' ? '<p class="review-done">✓ Revisión confirmada en esta sesión. No se actualizó ninguna base de datos.</p>' : ''}</div>`;
  return `<div class="detail-title"><div><h2>${item.subject}</h2><p>${item.id} · ${item.person} · Ejemplo ficticio</p></div>${statusBadge(status)}</div>
    <div class="case-steps"><span class="step-done">1. Abrir caso</span><span class="${status !== 'pending' ? 'step-done' : 'step-current'}">2. Leer con IA</span><span class="${status === 'completed' ? 'step-done' : ''}">3. Revisar</span></div>
    <div class="source-box"><div class="source-icon">▤</div><div><strong>Solicitud recibida</strong><p>${item.source}</p></div>${badge(item.sensitivity + ' · Simulado', 'neutral')}</div><div class="detail-section">${sectionHead('Asistente de lectura', 'La persona responsable siempre revisa el resultado.')}${ai}</div>`;
}
function people() {
  const selected = cases.find(item => item.id === currentCase);
  return `${pageIntro('MÓDULO DE ÁREA', 'Personas', 'Gestioná casos ficticios de información sensible y revisá una lectura asistida.', badge('Confidencial · Simulado', 'blue'))}
    <div class="module-heading"><div><span class="module-icon">♙</span><span><strong>Información confidencial</strong><small>En la arquitectura propuesta, estos datos estarían en una base separada y cifrada.</small></span></div><span>Perfil simulado: ${actorName()}</span></div>
    <div class="people-layout"><section class="panel cases-panel">${sectionHead('Casos', `${cases.length} ejemplos ficticios`)}<div class="case-list">${cases.map(item => `<button class="case-select ${item.id === currentCase ? 'selected' : ''}" data-action="select-case" data-id="${item.id}" ${item.id === currentCase ? 'aria-current="true"' : ''}><span class="case-icon">${item.type === 'Desempeño' ? '◈' : '▤'}</span><span class="grow"><strong>${item.subject}</strong><small>${item.id} · ${item.type}</small></span><span class="case-arrow">›</span></button>`).join('')}</div></section><section class="panel detail-panel">${caseDetail(selected)}</section></div>`;
}
function areaWork(area) {
  const name = titles[area];
  const items = operationCases.filter(item => item.area === name);
  const item = items.find(entry => entry.id === currentWork[area]);
  const status = state.operationStates[item.id];
  const result = status === 'pending'
    ? `<div class="ai-ready"><div><strong>Preparar el caso para revisión</strong><p>La IA podría resumir el pedido e identificar información pendiente.</p><small>La respuesta de esta demo está predefinida.</small></div>${button('✦ Simular lectura con IA', 'read-work', `data-id="${item.id}"`, 'primary')}</div>`
    : `<div class="ai-result"><div class="result-title"><span>✦</span><div><strong>Lectura de ejemplo</strong><p>Respuesta predefinida · IA no conectada</p></div>${statusBadge(status)}</div><div class="summary"><strong>Resumen</strong><p>${item.summary}</p><strong class="next-label">Para continuar</strong><p>${item.nextStep}</p></div>${status === 'review' ? `<label class="check-row"><input type="checkbox" id="work-confirm"> Revisé el resultado. Esta acción no ejecuta el proceso real.</label>${button('Confirmar revisión', 'confirm-work', `data-id="${item.id}"`, 'primary')}` : '<p class="review-done">✓ Revisión confirmada en esta sesión. No se ejecutó ninguna acción real.</p>'}</div>`;
  return `${pageIntro('', name, 'Un ejemplo de cómo organizar solicitudes y reducir trabajo manual.', badge('Área ilustrativa', 'blue'))}
    <div class="module-heading"><div><span class="module-icon">▤</span><span><strong>Procesos de ejemplo</strong><small>Estos casos son ficticios; no representan requisitos definidos.</small></span></div></div>
    <div class="people-layout"><section class="panel cases-panel">${sectionHead('Elegí un caso', `${items.length} ejemplos para explorar`)}<div class="case-list">${items.map(entry => `<button class="case-select ${entry.id === item.id ? 'selected' : ''}" data-action="select-work" data-area="${area}" data-id="${entry.id}" ${entry.id === item.id ? 'aria-current="true"' : ''}><span class="case-icon">▤</span><span class="grow"><strong>${entry.title}</strong><small>${entry.id} · ${entry.detail}</small></span><span class="case-arrow">›</span></button>`).join('')}</div></section>
    <section class="panel detail-panel"><div class="detail-title"><div><h2>${item.title}</h2><p>${item.id} · ${item.detail}</p></div>${statusBadge(status)}</div>
    <div class="case-steps"><span class="step-done">1. Abrir caso</span><span class="${status !== 'pending' ? 'step-done' : 'step-current'}">2. Leer con IA</span><span class="${status === 'completed' ? 'step-done' : ''}">3. Revisar</span></div>
    <div class="source-box"><div class="source-icon">▤</div><div><strong>Solicitud recibida</strong><p>${item.source}</p></div></div>
    <div class="detail-section">${sectionHead('Asistente de lectura', 'La persona responsable siempre revisa el resultado.')}${result}</div></section></div>`;
}
function access() {
  const form = state.role === 'it' ? `<section class="panel request-form">${sectionHead('Nueva solicitud', 'Seleccioná únicamente el caso ficticio necesario')}<form id="request-form"><div class="form-grid"><label>Caso<select name="caseId">${cases.map(item => `<option value="${item.id}" ${item.id === currentCase ? 'selected' : ''}>${caseName(item)}</option>`).join('')}</select></label><label>Motivo<select name="reason"><option value="">Seleccionar motivo</option><option>Soporte de incidencia</option><option>Validación técnica</option></select></label></div><p class="form-note">La solicitud es ficticia. No ingreses información real. La aprobación no establece un permiso real ni una caducidad automática.</p><button class="button primary" type="submit">Enviar solicitud simulada</button></form></section>`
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
  return `${pageIntro('', 'Arquitectura de referencia', 'Cómo se conectarían la web, los datos de cada área y la IA.', badge('Propuesta · No desplegada', 'blue'))}
    <div class="architecture-banner"><span>◇</span><div><strong>Una web, módulos por área y datos de Personas separados</strong><p>La web consulta una API. La API verifica permisos antes de acceder a los datos o solicitar una lectura con IA.</p></div></div>
    <section class="panel architecture-panel">${sectionHead('Así viajaría la información', 'Propuesta conceptual: las flechas indican comunicaciones, no servicios conectados en esta demo.')}
      <div class="system-diagram">
        <div class="diagram-entry"><div class="diagram-node"><span>USUARIOS</span><strong>Personas y otras áreas</strong><small>Acceso con Microsoft Entra ID</small></div><span class="diagram-arrow" aria-hidden="true">→</span><div class="diagram-node"><span>EXPERIENCIA</span><strong>Web propia</strong><small>Módulos por área</small></div><span class="diagram-arrow" aria-hidden="true">→</span><div class="diagram-node api-node"><span>LÓGICA Y PERMISOS</span><strong>API / backend</strong><small>Autentica y autoriza cada consulta</small></div></div>
        <div class="diagram-branch-label">La API consulta los datos autorizados y, cuando se solicita, utiliza IA</div>
        <div class="diagram-destinations">
          <div class="diagram-node"><span>API ↔ DATOS DE OTRAS ÁREAS</span><strong>Base de los módulos</strong><small>Operaciones, Compras y otros ejemplos</small></div>
          <div class="diagram-node private-node"><span>API ↔ DATOS CONFIDENCIALES</span><strong>Base separada de Personas</strong><small>Remuneraciones y desempeño · cifrado y acceso restringido</small></div>
          <div class="diagram-node ai-node"><span>API ↔ ASISTENCIA OPCIONAL</span><strong>Servicios de IA</strong><small>Extraen o resumen datos autorizados; devuelven un resultado para revisión</small></div>
        </div><p class="diagram-note">Identidad, claves, red privada y auditoría son controles transversales. El cifrado en reposo no evita por sí solo el acceso de administradores privilegiados.</p>
      </div>
      <p class="component-prompt">Conocé cada componente de la propuesta</p>
      <div class="flow" aria-label="Componentes de la arquitectura">${architecture.map(step => `<button class="flow-step ${step.id === architectureStep ? 'selected' : ''}" data-action="architecture-step" data-id="${step.id}" aria-pressed="${step.id === architectureStep}"><strong>${step.name}</strong><small>${step.service}</small><span class="step-link">Ver detalle →</span></button>`).join('')}</div>
      <div class="architecture-detail"><div><h2>${selected.name}</h2><span class="service-name">${selected.service}</span></div><p>${selected.detail}</p></div>
    </section>
    <div class="architecture-grid"><section class="panel">${sectionHead('¿Dónde entra la IA?', 'Ejemplo de lectura con revisión humana')}<ol class="steps"><li><b>1</b><span>La persona abre un caso desde la web.</span></li><li><b>2</b><span>La API valida su acceso y obtiene la información permitida.</span></li><li><b>3</b><span>Si pide asistencia, la API envía solo lo necesario al servicio de IA, sujeto a las políticas de privacidad.</span></li><li><b>4</b><span>La IA devuelve un resumen o campos; la persona los revisa. No decide ni modifica datos automáticamente.</span></li></ol><p class="explanation-note">La IA necesita procesar contenido legible: hay que definir qué se descifra, dónde y bajo qué permisos.</p></section><section class="panel">${sectionHead('Acceso puntual de TI', 'Propuesta para una situación excepcional')}<ol class="steps"><li><b>1</b><span>TI solicita acceso indicando motivo y alcance.</span></li><li><b>2</b><span>Personas o el responsable designado decide.</span></li><li><b>3</b><span>Se concede acceso mínimo y temporal, con revocación.</span></li><li><b>4</b><span>Se registra la actividad sin incluir datos sensibles.</span></li></ol>${button('Probar solicitud simulada →', 'navigate', 'data-view="accesos"', 'link-button')}</section></div>
    <section class="panel production-panel">${sectionHead('Antes de implementarlo', 'Decisiones de seguridad y operación que deben validarse')}<ul class="production-list"><li>Definir roles, acceso por dato, responsables y segregación de funciones.</li><li>Acordar cifrado, custodia y rotación de claves, redes, copias y recuperación.</li><li>Validar región, retención y datos enviados a IA; proteger índices, registros y resultados.</li><li>Probar el acceso excepcional, su caducidad y revocación, además de la auditoría.</li></ul></section>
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
  const pages = { inicio: dashboard, personas: people, operaciones: () => areaWork('operaciones'), compras: () => areaWork('compras'), accesos: access, actividad: activity, arquitectura: architectureView };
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
  if (target.id === 'reset') { state = newState(); currentCase = cases[0].id; currentWork = { operaciones: 'OP-201', compras: 'CO-201' }; architectureStep = architecture[0].id; notice = 'Demo reiniciada.'; navigate('inicio'); return; }
  const { action, id, decision } = target.dataset;
  if (action === 'navigate') { notice = ''; navigate(target.dataset.view); }
  if (action === 'open-case') { currentCase = id; notice = ''; navigate('personas'); }
  if (action === 'select-case') { currentCase = id; notice = ''; render(); }
  if (action === 'select-work') { currentWork[target.dataset.area] = id; notice = ''; render(); }
  if (action === 'architecture-step') { architectureStep = id; render(); }
  if (action === 'read-ai') act(() => readWithAI(state, id));
  if (action === 'confirm-review') act(() => confirmReview(state, id, document.querySelector('#review-confirm').checked));
  if (action === 'decide') act(() => decideRequest(state, id, decision));
  if (action === 'read-work') act(() => readWorkWithAI(state, id));
  if (action === 'confirm-work') act(() => confirmWorkReview(state, id, document.querySelector('#work-confirm').checked));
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
