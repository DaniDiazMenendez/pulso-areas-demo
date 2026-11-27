import { documents, architecture, newState, setRole, selectDocument, simulateReading, confirmReview } from './model.js';

const $ = selector => document.querySelector(selector);
let state = newState();
let activeArchitecture = 'access';
const escapeHTML = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

function renderDocuments() {
  const isPeople = state.role === 'personas';
  $('#role-explainer').textContent = isPeople
    ? 'Puede explorar los ejemplos de su área y revisar la información extraída.'
    : 'Administra la plataforma; el contenido confidencial no se muestra en este recorrido simulado.';
  $('#document-count').textContent = isPeople ? `${documents.length} ejemplos` : 'Sin acceso al contenido';
  $('#document-list').innerHTML = isPeople ? documents.map(item => `<button type="button" class="document-row ${state.documentId === item.id ? 'selected' : ''}" data-document="${item.id}" aria-pressed="${state.documentId === item.id}">
    <span class="document-icon" aria-hidden="true">▤</span><span class="document-name"><strong>${item.title}</strong><small>${item.detail}</small></span><span class="document-kind">${item.category}</span><span class="document-arrow" aria-hidden="true">↗</span></button>`).join('') :
    '<div class="restricted"><span aria-hidden="true">◈</span><div><strong>Contenido de Personas restringido</strong><p>En esta demostración, el perfil de TI no ve documentos ni datos de Personas. En un sistema real, este límite depende de controles técnicos, privilegios y custodia de claves.</p></div></div>';
  renderDetail();
}

function renderDetail() {
  const detail = $('#detail');
  if (state.role !== 'personas') {
    detail.innerHTML = '<div class="detail-empty"><span aria-hidden="true">↗</span><div><strong>¿Cómo se protegería esta información?</strong><p>Explorá la arquitectura para ver el aislamiento propuesto y sus límites.</p><button class="inline-link" type="button" data-open-architecture>Ver arquitectura →</button></div></div>';
    return;
  }
  const document = documents.find(item => item.id === state.documentId);
  if (!document) {
    detail.innerHTML = '<div class="detail-empty"><span aria-hidden="true">↗</span><div><strong>Elegí un documento para comenzar</strong><p>El caso de ejemplo se abrirá aquí, sin cargar ni enviar archivos.</p></div></div>';
    return;
  }
  let action;
  if (state.stage === 'selected') {
    action = `<div class="reading-intro"><div><span class="result-label">DOCUMENTO DE EJEMPLO</span><h4>${document.title}</h4><p>${document.fictionalName} · ${document.detail}. El contenido es inventado para esta demostración.</p></div><button type="button" class="button button-primary" data-read>Simular lectura con IA <span aria-hidden="true">→</span></button></div><p class="under-note">La lectura está predefinida; no se ejecuta un modelo de IA ni se envía información.</p>`;
  } else {
    action = `<div class="result-heading"><div><span class="result-label">PROPUESTA SIMULADA</span><h4>Datos para revisar</h4></div><span class="review-status">${state.stage === 'confirmed' ? 'Revisión confirmada' : 'Pendiente de revisión'}</span></div>
      <div class="result-fields">${document.fields.map(([label, value]) => `<div><span>${label}</span><strong>${value}</strong></div>`).join('')}</div>
      <div class="assistant-note"><span class="assistant-icon" aria-hidden="true">✳</span><div><strong>Lectura de ejemplo</strong><p>${document.observation}</p></div></div>
      ${state.stage === 'review' ? '<label class="review-check"><input id="reviewed" type="checkbox"> Revisé los datos del ejemplo y entiendo que requieren validación humana.</label><button type="button" class="button button-primary" data-confirm>Confirmar revisión <span aria-hidden="true">→</span></button><p class="under-note">Esta acción solo cambia la demo en esta pestaña; no guarda ni envía datos.</p>' : '<div class="confirmation" role="status" tabindex="-1">✓ Revisión confirmada en esta demostración. Ningún dato fue enviado o guardado en un sistema.</div>'}`;
  }
  detail.innerHTML = `<div class="detail-card">${action}<p class="detail-error" id="detail-error" role="alert" hidden></p></div>`;
}

function renderArchitecture() {
  $('#architecture-flow').innerHTML = architecture.map(item => `<button type="button" class="flow-node ${item.id === activeArchitecture ? 'selected' : ''}" data-arch="${item.id}" aria-pressed="${item.id === activeArchitecture}">
    <span class="flow-number">${item.step}</span><span class="flow-body"><small>${item.label}</small><strong>${item.title}</strong><span>${item.subtitle}</span></span><span class="flow-arrow" aria-hidden="true">↗</span></button>`).join('');
  const item = architecture.find(entry => entry.id === activeArchitecture);
  $('#architecture-detail').innerHTML = `<p class="section-kicker">ETAPA ${item.step} / ${item.label.toUpperCase()}</p><h3 tabindex="-1" id="arch-detail-title">${item.title}</h3><p>${item.summary}</p><div class="detail-divider"></div><span class="detail-label">SERVICIOS CANDIDATOS</span><div class="service-tags">${item.services.map(service => `<span>${service}</span>`).join('')}</div><div class="control-box"><strong>Qué cuidar</strong><p>${item.controls}</p></div>`;
}
function setView(view) {
  const isArchitecture = view === 'architecture';
  $('#experience-view').hidden = isArchitecture;
  $('#architecture-view').hidden = !isArchitecture;
  document.querySelectorAll('.nav-button').forEach(button => {
    const active = button.dataset.view === view;
    button.classList.toggle('active', active);
    if (active) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
  window.scrollTo({ top: 0, behavior: 'instant' });
  (isArchitecture ? $('#architecture-view h1') : $('#experience-view h1')).focus({ preventScroll: true });
}
document.querySelectorAll('.view h1').forEach(heading => heading.tabIndex = -1);
document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.view) setView(button.dataset.view);
  if (button.hasAttribute('data-open-architecture')) setView('architecture');
  if (button.dataset.arch) {
    activeArchitecture = button.dataset.arch;
    renderArchitecture();
    $(`[data-arch="${activeArchitecture}"]`).focus();
  }
  try {
    if (button.dataset.document) {
      state = selectDocument(state, button.dataset.document);
      renderDocuments();
      $(`[data-document="${state.documentId}"]`).focus();
    }
    if (button.hasAttribute('data-read')) {
      state = simulateReading(state);
      renderDetail();
      $('#reviewed').focus();
    }
    if (button.hasAttribute('data-confirm')) {
      state = confirmReview(state, $('#reviewed').checked);
      renderDetail();
      $('.confirmation').focus();
    }
  } catch (error) {
    const target = $('#detail-error');
    if (target) { target.textContent = error.message; target.hidden = false; }
    else console.error('No se pudo completar la acción:', error);
  }
});
$('#role-select').addEventListener('change', event => {
  state = setRole(state, event.target.value);
  renderDocuments();
});
renderDocuments();
renderArchitecture();
