const express = require('express');
const cors = require('cors');
const {
  generateMatriculaPdf,
  generateBoletinCalificacionesPdf,
} = require('./pdf-generator');

const app = express();
const PORT = process.env.PORT || 3001;
const SERVICE_NAME = 'academic-reports-service';

// Middlewares
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Logging middleware
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(
      `[${new Date().toISOString()}] [${SERVICE_NAME}] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${duration}ms)`,
    );
  });
  next();
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: SERVICE_NAME,
    version: '1.0.0',
    port: PORT,
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

// Generación de certificado oficial de matrícula en PDF
app.post('/api/documents/matricula-certificate', async (req, res) => {
  try {
    const { matriculaId, estudianteId } = req.body;

    if (!matriculaId || !estudianteId) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'matriculaId y estudianteId son obligatorios.',
      });
    }

    const pdfBuffer = await generateMatriculaPdf(req.body);

    // Si el cliente pide base64 por header o query param
    if (req.query.format === 'base64') {
      return res.status(200).json({
        success: true,
        documentType: 'CERTIFICADO_MATRICULA',
        matriculaId,
        fileName: `certificado-matricula-${matriculaId}.pdf`,
        contentType: 'application/pdf',
        sizeBytes: pdfBuffer.length,
        base64: pdfBuffer.toString('base64'),
      });
    }

    // Por defecto retorna el archivo binario PDF listo para visualizar o descargar
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `inline; filename="certificado-matricula-${matriculaId}.pdf"`,
    );
    res.setHeader('Content-Length', pdfBuffer.length);
    return res.end(pdfBuffer);
  } catch (error) {
    console.error(`[${SERVICE_NAME}] Error generando certificado:`, error);
    return res.status(500).json({
      error: 'Internal Server Error',
      message: 'No fue posible generar el certificado en PDF.',
      details: error.message,
    });
  }
});

// Generación de boletín de notas en PDF
app.post('/api/documents/boletin-calificaciones', async (req, res) => {
  try {
    const { matriculaId, estudianteId } = req.body;

    if (!matriculaId || !estudianteId) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'matriculaId y estudianteId son obligatorios.',
      });
    }

    const pdfBuffer = await generateBoletinCalificacionesPdf(req.body);

    if (req.query.format === 'base64') {
      return res.status(200).json({
        success: true,
        documentType: 'BOLETIN_CALIFICACIONES',
        matriculaId,
        fileName: `boletin-calificaciones-${matriculaId}.pdf`,
        contentType: 'application/pdf',
        sizeBytes: pdfBuffer.length,
        base64: pdfBuffer.toString('base64'),
      });
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `inline; filename="boletin-calificaciones-${matriculaId}.pdf"`,
    );
    res.setHeader('Content-Length', pdfBuffer.length);
    return res.end(pdfBuffer);
  } catch (error) {
    console.error(`[${SERVICE_NAME}] Error generando boletín:`, error);
    return res.status(500).json({
      error: 'Internal Server Error',
      message: 'No fue posible generar el boletín en PDF.',
      details: error.message,
    });
  }
});

// Endpoint de cálculo y analítica académica
app.post('/api/metrics/resumen-academico', (req, res) => {
  try {
    const { calificaciones = [], asistencias = [] } = req.body;

    const notas = calificaciones.map((c) => Number(c.valor) || 0);
    const sumaNotas = notas.reduce((acc, curr) => acc + curr, 0);
    const promedio = notas.length > 0 ? Number((sumaNotas / notas.length).toFixed(2)) : 0;

    const totalAsistencias = asistencias.length;
    const presentes = asistencias.filter((a) => a.estado === 'presente').length;
    const porcentajeAsistencia =
      totalAsistencias > 0
        ? Number(((presentes / totalAsistencias) * 100).toFixed(1))
        : 100;

    res.status(200).json({
      success: true,
      service: SERVICE_NAME,
      resumen: {
        totalEvaluaciones: notas.length,
        promedioGeneral: promedio,
        estadoRendimiento: promedio >= 3.0 ? 'SATISFACTORIO' : 'EN_RIESGO',
        totalSesionesRegistradas: totalAsistencias,
        porcentajeAsistencia,
        alertaInasistencia: porcentajeAsistencia < 80,
      },
    });
  } catch (error) {
    res.status(500).json({
      error: 'Internal Server Error',
      details: error.message,
    });
  }
});

// Iniciar servidor
const server = app.listen(PORT, () => {
  console.log(`=======================================================`);
  console.log(`🚀 [${SERVICE_NAME}] Microservicio iniciado con éxito`);
  console.log(`📡 Puerto: ${PORT} | URL: http://localhost:${PORT}`);
  console.log(`🩺 Health: http://localhost:${PORT}/health`);
  console.log(`=======================================================`);
});

module.exports = { app, server };
