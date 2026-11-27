export const cases = [
  {
    id: 'PER-101', type: 'Remuneración', person: 'Persona ficticia A',
    subject: 'Actualización de remuneración', status: 'pending', sensitivity: 'Restringido',
    source: 'Solicitud ficticia: actualizar la remuneración de Persona A de 1.000 a 1.100 unidades a partir del próximo período. Falta adjuntar la autorización correspondiente.',
    fields: [['Persona', 'Persona ficticia A'], ['Valor actual → propuesto', '1.000 → 1.100 unidades ficticias'], ['Autorización', 'Pendiente']],
    summary: 'Se solicita actualizar de 1.000 a 1.100 unidades ficticias en el próximo período. Falta la autorización.',
    nextStep: 'Verificar la autorización antes de continuar. La lectura no aprueba ni modifica la remuneración.'
  },
  {
    id: 'PER-102', type: 'Desempeño', person: 'Persona ficticia B',
    subject: 'Evaluación de desempeño', status: 'pending', sensitivity: 'Restringido',
    source: 'Evaluación ficticia de Persona B para el período de ejemplo. El registro está cargado, pero falta la fecha de conversación de seguimiento.',
    fields: [['Persona', 'Persona ficticia B'], ['Ciclo', 'Período de ejemplo'], ['Seguimiento', 'Fecha pendiente']],
    summary: 'La evaluación está cargada y falta registrar la fecha de conversación de seguimiento.',
    nextStep: 'Completar la fecha de seguimiento. La lectura no califica a la persona ni recomienda decisiones laborales.'
  },
  {
    id: 'PER-103', type: 'Incorporación', person: 'Persona ficticia C',
    subject: 'Solicitud de incorporación', status: 'pending', sensitivity: 'Confidencial',
    source: 'Solicitud ficticia de incorporación para Persona C en el área de operaciones.',
    fields: [['Tipo de solicitud', 'Incorporación'], ['Persona', 'Persona ficticia C'], ['Área de destino', 'Operaciones']],
    summary: 'Se identificó una solicitud de incorporación al área de operaciones.',
    nextStep: 'Comprobar la información con el área solicitante antes de continuar.'
  }
];
export const operationCases = [
  { id: 'OP-201', title: 'Coordinar mantenimiento', area: 'Operaciones', detail: 'Solicitud de revisión de una bomba', source: 'Solicitud ficticia: revisar la bomba de la línea 2 durante la próxima parada programada. Falta asignar responsable.', summary: 'Se solicita revisar la bomba de la línea 2 en la próxima parada.', nextStep: 'Asignar un responsable antes de coordinar la revisión.', status: 'pending' },
  { id: 'OP-202', title: 'Registrar incidencia', area: 'Operaciones', detail: 'Seguimiento de una incidencia de equipo', source: 'Registro ficticio: el equipo de empaque presentó una interrupción. Se necesita confirmar el horario de revisión.', summary: 'Se informó una interrupción en el equipo de empaque.', nextStep: 'Confirmar el horario de revisión con el equipo.', status: 'pending' },
  { id: 'CO-201', title: 'Revisar solicitud de compra', area: 'Compras', detail: 'Solicitud interna de materiales', source: 'Solicitud ficticia: comprar 20 filtros para mantenimiento. El pedido no incluye fecha requerida.', summary: 'Se solicitan 20 filtros para mantenimiento.', nextStep: 'Solicitar la fecha requerida antes de gestionar la compra.', status: 'pending' },
  { id: 'CO-202', title: 'Organizar cotización', area: 'Compras', detail: 'Seguimiento de una cotización', source: 'Registro ficticio: se recibió una cotización por materiales de embalaje. Falta revisar el plazo de entrega.', summary: 'Hay una cotización de materiales de embalaje para revisar.', nextStep: 'Revisar el plazo de entrega con el solicitante.', status: 'pending' }
];
export const statusLabels = { pending: 'Pendiente', review: 'En revisión', completed: 'Revisado' };
export const requestLabels = { pending: 'Pendiente', approved: 'Aprobado', denied: 'Rechazado', revoked: 'Revocado' };
export const architecture = [
  { id: 'access', name: 'Identidad y acceso', service: 'Microsoft Entra ID', detail: 'La web del cliente autentica con Entra ID. MFA y acceso condicional se aplican según las políticas acordadas; la autorización por rol y dato se valida en el backend.' },
  { id: 'application', name: 'Aplicación y API', service: 'App Service / Container Apps', detail: 'La web propia presenta los módulos y llama a una API por HTTPS. La API autentica, comprueba los permisos y consulta solo los datos correspondientes; usa identidades administradas y no expone secretos en el navegador.' },
  { id: 'areas', name: 'Otros módulos', service: 'Azure SQL / Azure Storage', detail: 'Operaciones y Compras son ejemplos de áreas con datos separados del dominio de Personas. Cada módulo usa la API y sus permisos para consultar o actualizar su información.' },
  { id: 'people', name: 'Base separada de Personas', service: 'Azure SQL + Azure Storage', detail: 'Una base y archivos independientes alojan remuneraciones y desempeño cifrados en reposo; la comunicación viaja cifrada. La API autorizada recupera los datos para mostrarlos. Evaluar Always Encrypted para columnas sensibles y dónde se descifran.' },
  { id: 'ai', name: 'IA asistida', service: 'Microsoft Foundry · Azure AI Document Intelligence', detail: 'La API, después de autorizar, envía solo el contenido permitido para extraer campos de documentos o resumir información. El servicio debe procesar datos legibles; cifrado en reposo no implica que la IA opere sobre texto cifrado. El resultado vuelve a la web para revisión humana. Validar región, retención y datos enviados.' },
  { id: 'keys', name: 'Claves y acceso puntual', service: 'Key Vault / Managed HSM · Entra PIM', detail: 'Definir custodia de claves, segregación de funciones y acceso excepcional de TI con aprobación y auditoría. Una base separada o PIM por sí solos no impiden que administradores privilegiados accedan a datos o claves.' },
  { id: 'audit', name: 'Auditoría y operación', service: 'Azure Monitor · auditoría SQL · Defender', detail: 'Registrar quién accede y qué operación realiza sin incluir contenido sensible. Acordar retención, respaldo, restauración, revocación, eliminación y respuesta a incidentes.' }
];
const requireRole = (state, role) => {
  if (state.role !== role) throw new Error('Esta acción no está disponible para el perfil seleccionado.');
};
const findCase = id => {
  const record = cases.find(item => item.id === id);
  if (!record) throw new Error('El caso no existe.');
  return record;
};
const withEvent = (state, actor, action, subject) => ({
  ...state, events: [{ id: state.nextEventId, actor, action, subject }, ...state.events], nextEventId: state.nextEventId + 1
});
export function newState() {
  return {
    role: 'personas',
    caseStates: Object.fromEntries(cases.map(item => [item.id, item.status])),
    operationStates: Object.fromEntries(operationCases.map(item => [item.id, item.status])),
    requests: [],
    events: [{ id: 1, actor: 'Sistema de demo', action: 'Inicio de la demostración', subject: 'Datos ficticios' }],
    nextEventId: 2,
    nextRequestId: 1
  };
}
export function switchRole(state, role) {
  if (!['personas', 'it'].includes(role)) throw new Error('Perfil no disponible.');
  return { ...state, role };
}
export function canViewCase(state, caseId) {
  findCase(caseId);
  return state.role === 'personas' || state.requests.some(request => request.caseId === caseId && request.status === 'approved');
}
export function readWithAI(state, caseId) {
  requireRole(state, 'personas');
  findCase(caseId);
  if (state.caseStates[caseId] !== 'pending') throw new Error('La lectura ya se realizó para este caso.');
  return withEvent({ ...state, caseStates: { ...state.caseStates, [caseId]: 'review' } }, 'Personas', 'Lectura simulada', caseId);
}
export function confirmReview(state, caseId, checked) {
  requireRole(state, 'personas');
  findCase(caseId);
  if (state.caseStates[caseId] !== 'review') throw new Error('Primero realizá la lectura simulada.');
  if (!checked) throw new Error('Confirmá que revisaste el resultado antes de continuar.');
  return withEvent({ ...state, caseStates: { ...state.caseStates, [caseId]: 'completed' } }, 'Personas', 'Revisión confirmada', caseId);
}
export function requestAccess(state, caseId, reason) {
  requireRole(state, 'it');
  findCase(caseId);
  if (!['Soporte de incidencia', 'Validación técnica'].includes(reason)) throw new Error('Elegí un motivo para la solicitud.');
  if (state.requests.some(request => request.caseId === caseId && ['pending', 'approved'].includes(request.status))) throw new Error('Ya existe una solicitud pendiente o aprobada para ese caso.');
  const request = { id: `ACC-${String(state.nextRequestId).padStart(3, '0')}`, caseId, reason, status: 'pending' };
  return withEvent({ ...state, requests: [request, ...state.requests], nextRequestId: state.nextRequestId + 1 }, 'TI', 'Acceso solicitado', request.id);
}
export function decideRequest(state, requestId, decision) {
  requireRole(state, 'personas');
  const request = state.requests.find(item => item.id === requestId);
  if (!request) throw new Error('La solicitud no existe.');
  if (!['approved', 'denied', 'revoked'].includes(decision)) throw new Error('La decisión no es válida.');
  if ((decision === 'revoked' && request.status !== 'approved') || (decision !== 'revoked' && request.status !== 'pending')) throw new Error('La solicitud ya cambió de estado.');
  const requests = state.requests.map(item => item.id === requestId ? { ...item, status: decision } : item);
  return withEvent({ ...state, requests }, 'Personas', decision === 'approved' ? 'Acceso aprobado' : decision === 'denied' ? 'Acceso rechazado' : 'Acceso revocado', requestId);
}
export function readWorkWithAI(state, id) {
  const item = operationCases.find(entry => entry.id === id);
  if (!item) throw new Error('El proceso no existe.');
  if (state.operationStates[id] !== 'pending') throw new Error('La lectura ya se realizó para este caso.');
  return withEvent({ ...state, operationStates: { ...state.operationStates, [id]: 'review' } }, state.role === 'it' ? 'TI' : 'Personas', 'Lectura simulada', id);
}
export function confirmWorkReview(state, id, checked) {
  const item = operationCases.find(entry => entry.id === id);
  if (!item) throw new Error('El proceso no existe.');
  if (state.operationStates[id] !== 'review') throw new Error('Primero realizá la lectura simulada.');
  if (!checked) throw new Error('Confirmá que revisaste el resultado antes de continuar.');
  return withEvent({ ...state, operationStates: { ...state.operationStates, [id]: 'completed' } }, state.role === 'it' ? 'TI' : 'Personas', 'Revisión confirmada', id);
}
