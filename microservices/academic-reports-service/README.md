# Microservicio de Reportes y Certificados Académicos (NexusEdu)

Microservicio desacoplado e independiente diseñado para la generación de documentos oficiales (PDF), certificados de matrícula, boletines de calificaciones y cálculo de métricas académicas.

## Arquitectura y Características
- **Función única y especializada**: Procesamiento de reportes y generación de documentos PDF vectoriales oficiales sin persistencia acoplada.
- **Comunicación REST**: Expone endpoints HTTP ligeros consumibles desde el backend central de NestJS o cualquier cliente externo.
- **Ejecución independiente**: Se ejecuta en un proceso/puerto separado (`PORT=3001`) o en contenedor Docker.

## Endpoints

| Método | Endpoint | Descripción |
| :--- | :--- | :--- |
| `GET` | `/health` | Health check del microservicio |
| `POST` | `/api/documents/matricula-certificate` | Genera el certificado oficial de matrícula en PDF (`application/pdf`) o JSON base64 (`?format=base64`) |
| `POST` | `/api/documents/boletin-calificaciones` | Genera el boletín de calificaciones acumuladas en PDF |
| `POST` | `/api/metrics/resumen-academico` | Calcula indicadores de rendimiento, promedio ponderado y alertas de inasistencia |

## Cómo ejecutar

### Opción 1: Proceso local independiente (Node.js)
```bash
cd microservices/academic-reports-service
npm install
npm start
```
O desde la raíz del proyecto backend:
```bash
npm run start:reports-service
```

### Opción 2: Contenedor Docker
```bash
cd microservices/academic-reports-service
docker compose up -d
```

### Ejecutar Pruebas Unitarias
```bash
cd microservices/academic-reports-service
npm test
```
