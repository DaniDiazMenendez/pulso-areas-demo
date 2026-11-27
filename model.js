export const cases = [
  {
    id: 'PER-101', type: 'Remuneración', person: 'Persona ficticia A',
    subject: 'Actualización de remuneración', status: 'pending', sensitivity: 'Restringido',
    source: 'Solicitud ficticia de actualización para Persona A. Sin importes ni datos reales.',
    fields: [['Tipo de solicitud', 'Actualización de remuneración'], ['Persona', 'Persona ficticia A'], ['Monto', 'No incluido en el ejemplo']],
    summary: 'Se identificó una solicitud de actualización. El ejemplo no contiene importes y requiere validación del equipo de Personas.'
  },
  {
    id: 'PER-102', type: 'Desempeño', person: 'Persona ficticia B',
    subject: 'Evaluación de desempeño', status: 'pending', sensitivity: 'Restringido',
    source: 'Registro ficticio de evaluación para Persona B. Sin calificaciones ni conclusiones reales.',
    fields: [['Tipo de registro', 'Evaluación de desempeño'], ['Persona', 'Persona ficticia B'], ['Ciclo', 'Período de ejemplo']],
    summary: 'El ejemplo contiene una evaluación pendiente de revisión. No se infiere una calificación ni se recomienda una decisión laboral.'
  },
  {
    id: 'PER-103', type: 'Incorporación', person: 'Persona ficticia C',
    subject: 'Solicitud de incorporación', status: 'pending', sensitivity: 'Confidencial',
    source: 'Solicitud ficticia de incorporación para Persona C en el área de operaciones.',
    fields: [['Tipo de solicitud', 'Incorporación'], ['Persona', 'Persona ficticia C'], ['Área de destino', 'Operaciones']],
    summary: 'Se identificó una solicitud de incorporación al área de operaciones. Personas debe comprobar los datos antes de continuar.'
  }
];
export const operationCases = [
  { id: 'OP-201', title: 'Revisar solicitud interna', area: 'Operaciones', detail: 'Ejemplo de coordinación entre áreas', status: 'pending' },
  { id: 'OP-202', title: 'Actualizar registro de proceso', area: 'Operaciones', detail: 'Ejemplo de una actividad administrativa', status: 'pending' },
  { id: 'OP-203', title: 'Preparar resumen de seguimiento', area: 'Operaciones', detail: 'Ejemplo de información para el equipo', status: 'pending' }
];
export const statusLabels = { pending: 'Pendiente', review: 'En revisión', completed: 'Revisado' };
export const requestLabels = { pending: 'Pendiente', approved: 'Aprobado', denied: 'Rechazado', revoked: 'Revocado' };
export const architecture = [
  { id: 'access', name: 'Identidad y acceso', service: 'Microsoft Entra ID', detail: 'La web del cliente autentica con Entra ID. MFA y acceso condicional se aplican según las políticas acordadas; la autorización por rol y dato se valida en el backend.' },
  { id: 'application', name: 'Aplicación y módulos', service: 'App Service / Container Apps', detail: 'La web se comunica con una API propia. El backend aplica permisos, separa dominios y usa identidades administradas; no expone secretos en el navegador.' },
  { id: 'people', name: 'Dominio de Personas', service: 'Azure SQL + Azure Storage', detail: 'Base y archivos de Personas separados del resto de los módulos. Cifrado en tránsito y reposo y acceso mediante red privada e identidades autorizadas. Evaluar Always Encrypted para columnas sensibles.' },
  { id: 'ai', name: 'Lectura asistida', service: 'Azure AI Document Intelligence / Foundry', detail: 'El backend autorizado inicia la extracción. Se valida qué datos pueden salir a cada servicio, su región y retención; los resultados requieren revisión humana. Si se usa búsqueda, aplicar permisos por documento y fragmento.' },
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
export function completeOperation(state, id) {
  const item = operationCases.find(entry => entry.id === id);
  if (!item) throw new Error('El proceso no existe.');
  if (state.operationStates[id] !== 'pending') throw new Error('El proceso ya está completado.');
  return withEvent({ ...state, operationStates: { ...state.operationStates, [id]: 'completed' } }, state.role === 'it' ? 'TI' : 'Personas', 'Actividad de ejemplo completada', id);
}
