# Pulso · Procesos con contexto

Demo genérica de una aplicación modular de procesos por área. El panel permite recorrer casos ficticios de Personas, simular una lectura asistida y confirmar su revisión. Un módulo de Operaciones ilustra el seguimiento de actividades que no representan requisitos del cliente. El flujo de acceso puntual permite a TI solicitar acceso a un caso ficticio, y a Personas aprobarlo, rechazarlo o revocarlo. La pestaña de arquitectura presenta una propuesta Microsoft.

**No es una solución de producción**: el sitio no inicia sesión, no recibe documentos, no tiene IA conectada y no implementa permisos, cifrado, base de datos ni integraciones. La lectura es predefinida; el acceso aprobado en la demo no vence automáticamente. Todos los ejemplos son inventados. El estado existe solo en memoria y se pierde al recargar o reiniciar. No introducir datos reales ni confidenciales en el sitio.

## Arquitectura propuesta

La aplicación real necesitaría autenticación con Microsoft Entra ID, autorización comprobada en el backend, dominios y datos de Personas separados, cifrado, claves bajo custodia adecuada, redes privadas y auditoría con datos minimizados. La separación de bases no elimina por sí sola el acceso de administradores privilegiados: hay que diseñar segregación de funciones, acceso excepcional, claves, respaldo y recuperación junto con Personas, TI y Seguridad.

La extracción y recuperación con IA requerirían controles de permisos sobre documentos e índices, revisión humana, protección de registros y validación de región y retención en los servicios concretos elegidos. La arquitectura es un punto de partida sujeto a validación técnica, legal y de privacidad, no una garantía de cumplimiento.

## Uso y publicación

Requiere Node.js 24 o posterior para las pruebas. Ejecutar `npm test` y servir la carpeta con `python -m http.server 8000`; abrir `http://localhost:8000`. Los archivos son estáticos y no dependen de servicios externos. GitHub Actions ejecuta las pruebas y publica en GitHub Pages al actualizar `main`.
