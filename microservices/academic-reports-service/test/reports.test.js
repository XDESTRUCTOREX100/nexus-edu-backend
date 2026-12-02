const test = require('node:test');
const assert = require('node:assert/strict');
const { app, server } = require('../src/server');

test('Microservicio Academic Reports', async (t) => {
  const address = server.address();
  const baseUrl = `http://localhost:${address.port}`;

  await t.test('GET /health debe retornar status ok', async () => {
    const res = await fetch(`${baseUrl}/health`);
    assert.equal(res.status, 200);
    const json = await res.json();
    assert.equal(json.status, 'ok');
    assert.equal(json.service, 'academic-reports-service');
  });

  await t.test(
    'POST /api/documents/matricula-certificate debe validar campos obligatorios',
    async () => {
      const res = await fetch(`${baseUrl}/api/documents/matricula-certificate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      assert.equal(res.status, 400);
      const json = await res.json();
      assert.equal(json.error, 'Bad Request');
    },
  );

  await t.test(
    'POST /api/documents/matricula-certificate debe generar PDF válido',
    async () => {
      const payload = {
        matriculaId: 10,
        estudianteId: 50,
        estudianteNombre: 'Carlos Andrés Ruiz',
        periodoAcademico: '2026-1',
        fechaMatricula: '2026-02-10',
        estado: 'activa',
        inscripciones: [
          {
            cursoId: 1,
            docenteId: 2,
            docenteNombre: 'Prof. Mario Casas',
            grupo: 'A1',
            estado: 'activa',
          },
        ],
      };

      const res = await fetch(`${baseUrl}/api/documents/matricula-certificate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      assert.equal(res.status, 200);
      assert.equal(res.headers.get('content-type'), 'application/pdf');

      const arrayBuffer = await res.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      // Validar firma de archivo PDF (%PDF-)
      assert.equal(buffer.subarray(0, 4).toString(), '%PDF');
      assert.ok(buffer.length > 500, 'El PDF debe contener bytes');
    },
  );

  await t.test(
    'POST /api/documents/matricula-certificate en base64',
    async () => {
      const res = await fetch(
        `${baseUrl}/api/documents/matricula-certificate?format=base64`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ matriculaId: 1, estudianteId: 2 }),
        },
      );
      assert.equal(res.status, 200);
      const json = await res.json();
      assert.equal(json.success, true);
      assert.ok(json.base64.length > 0);
    },
  );

  await t.test(
    'POST /api/metrics/resumen-academico calcula métricas correctamente',
    async () => {
      const payload = {
        calificaciones: [{ valor: 4.5 }, { valor: 3.5 }],
        asistencias: [{ estado: 'presente' }, { estado: 'ausente' }],
      };

      const res = await fetch(`${baseUrl}/api/metrics/resumen-academico`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      assert.equal(res.status, 200);
      const json = await res.json();
      assert.equal(json.resumen.promedioGeneral, 4.0);
      assert.equal(json.resumen.porcentajeAsistencia, 50.0);
      assert.equal(json.resumen.alertaInasistencia, true);
    },
  );

  // Cerrar servidor al terminar pruebas
  server.close();
});
