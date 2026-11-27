export const documents = [
  { id: 'alta', title: 'Solicitud de incorporación', category: 'Movimiento de personal', owner: 'Equipo de Personas', fictionalName: 'Persona ficticia A', detail: 'Inicio de colaboración · Área de operaciones', fields: [['Tipo de solicitud', 'Incorporación'], ['Persona', 'Persona ficticia A'], ['Área de destino', 'Operaciones'], ['Fecha indicada', '15/04/2027']], observation: 'El documento de ejemplo incluye un pedido de incorporación. La fecha y el área deben ser verificadas por Personas.' },
  { id: 'desempeno', title: 'Resumen de desempeño', category: 'Información confidencial', owner: 'Equipo de Personas', fictionalName: 'Persona ficticia B', detail: 'Ciclo ilustrativo · Resumen de evaluación', fields: [['Tipo de documento', 'Resumen de desempeño'], ['Persona', 'Persona ficticia B'], ['Ciclo', 'Período de ejemplo'], ['Estado', 'Requiere revisión']], observation: 'El ejemplo menciona un resumen de desempeño. No se infiere una calificación ni se recomienda una decisión laboral.' },
  { id: 'remuneracion', title: 'Actualización de remuneración', category: 'Información restringida', owner: 'Equipo de Personas', fictionalName: 'Persona ficticia C', detail: 'Solicitud de actualización · Sin importes reales', fields: [['Tipo de solicitud', 'Actualización de remuneración'], ['Persona', 'Persona ficticia C'], ['Monto', 'No incluido en el ejemplo'], ['Estado', 'Requiere revisión']], observation: 'La solicitud es ficticia y no incluye importes. La información salarial requiere un acceso aún más acotado y validación humana.' }
];

export function newState() {
  return { role: 'personas', documentId: null, stage: 'select', events: [] };
}
export function setRole(state, role) {
  if (!['personas', 'it'].includes(role)) throw new Error('Perfil no disponible.');
  return { ...newState(), role };
}
export function selectDocument(state, id) {
  if (state.role !== 'personas') throw new Error('Este perfil no tiene acceso al contenido de Personas en la simulación.');
  if (!documents.some(document => document.id === id)) throw new Error('Documento no disponible.');
  return { ...state, documentId: id, stage: 'selected' };
}
export function simulateReading(state) {
  if (state.role !== 'personas' || state.stage !== 'selected' || !documents.some(document => document.id === state.documentId)) throw new Error('Primero elegí un documento disponible.');
  return { ...state, stage: 'review' };
}
export function confirmReview(state, reviewed) {
  if (state.role !== 'personas' || state.stage !== 'review') throw new Error('Primero simulá la lectura del documento.');
  if (!reviewed) throw new Error('Confirmá que revisaste los datos antes de continuar.');
  const document = documents.find(item => item.id === state.documentId);
  return { ...state, stage: 'confirmed', events: [...state.events, `Revisión simulada: ${document.title}`] };
}

export const architecture = [
  { id: 'access', step: '01', label: 'Acceso', title: 'Personas y otras áreas', subtitle: 'Aplicación web propia', summary: 'Cada usuario entra a la aplicación del cliente con una identidad verificable.', services: ['Microsoft Entra ID', 'Acceso condicional + MFA', 'Aplicación web'], controls: 'La autenticación no reemplaza la autorización. El backend debe validar los permisos para cada solicitud y dato; la demo solo simula el perfil.' },
  { id: 'api', step: '02', label: 'Aplicación', title: 'Backend y políticas', subtitle: 'API por dominio', summary: 'Una API valida identidad, permisos y ámbito antes de entregar información o iniciar un proceso.', services: ['API Management (opcional)', 'Azure Container Apps o App Service', 'Identidades administradas'], controls: 'Separar responsabilidades por dominio, negar por defecto y restringir acceso administrativo. El frontend nunca accede directamente a las bases ni contiene secretos.' },
  { id: 'people', step: '03', label: 'Personas', title: 'Datos confidenciales', subtitle: 'Dominio aislado', summary: 'El contenido de Personas se mantiene separado de los datos generales, con propiedad y políticas definidas por esa área.', services: ['Azure SQL Database separada', 'Azure Storage separado', 'Azure Key Vault / Managed HSM'], controls: 'Private Endpoints y acceso por identidades autorizadas. Cifrado en tránsito y reposo; evaluar Always Encrypted y separación de claves. Infraestructura y operadores privilegiados siguen siendo parte del modelo de amenazas.' },
  { id: 'ai', step: '04', label: 'Lectura con IA', title: 'Extracción con revisión', subtitle: 'Procesamiento gobernado', summary: 'El backend autorizado inicia extracción documental y, cuando corresponda, genera una propuesta para revisión humana.', services: ['Azure AI Document Intelligence', 'Azure OpenAI / Foundry (opcional)', 'Azure AI Search (opcional)'], controls: 'Validar permisos en recuperación y en cada fragmento del índice; evitar que los logs expongan datos. Revisar región, retención y condiciones específicas de los servicios elegidos. La IA no decide ni confirma acciones por sí sola.' },
  { id: 'governance', step: '05', label: 'Gobierno', title: 'Auditoría y operación', subtitle: 'Controles transversales', summary: 'Seguridad y Personas acuerdan quién administra, quién aprueba excepciones y cómo se investigan accesos.', services: ['Microsoft Entra PIM', 'Azure Monitor + auditoría SQL', 'Microsoft Defender for Cloud'], controls: 'Privilegios temporales, aprobaciones, alertas y trazas con datos minimizados; definir respaldo, recuperación, rotación, retención y borrado. Validar controles contra amenazas y normativa local.' }
];
