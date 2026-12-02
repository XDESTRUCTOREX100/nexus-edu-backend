const PDFDocument = require('pdfkit');
const crypto = require('crypto');

/**
 * Genera el Certificado Oficial de Matrícula en formato PDF (Buffer).
 */
function generateMatriculaPdf(data) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: 'A4',
        margin: 40,
        info: {
          Title: `Certificado de Matrícula #${data.matriculaId}`,
          Author: 'NexusEdu - Sistema de Gestión Académica',
          Subject: 'Certificado Oficial de Matrícula',
          Keywords: 'matricula, certificado, nexusedu, academico',
        },
      });

      const buffers = [];
      doc.on('data', (chunk) => buffers.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(buffers)));
      doc.on('error', (err) => reject(err));

      const folio =
        data.folio ||
        `FOLIO-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
      const fechaEmision = new Date().toLocaleDateString('es-CO', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });

      // --- ENCABEZADO INSTITUCIONAL ---
      doc.rect(40, 40, 515, 65).fill('#1E3A8A'); // Azul institucional oscuro

      doc.fillColor('#FFFFFF').fontSize(18).font('Helvetica-Bold');
      doc.text('NEXUS EDU - SISTEMA ACADÉMICO', 55, 52);

      doc.fontSize(10).font('Helvetica');
      doc.text('DIRECCIÓN DE ADMISIONES Y REGISTRO ACADÉMICO', 55, 74);
      doc.text(`Constancia Oficial Digital | Folio: ${folio}`, 55, 87);

      doc.moveDown(2);

      // --- TÍTULO DEL DOCUMENTO ---
      doc.fillColor('#0F172A').fontSize(14).font('Helvetica-Bold');
      doc.text('CERTIFICADO OFICIAL DE MATRÍCULA', 40, 125, {
        align: 'center',
      });

      doc.fontSize(9).font('Helvetica-Oblique').fillColor('#64748B');
      doc.text(
        'El suscrito Director de Registro Académico hace constar que el estudiante se encuentra legalmente matriculado:',
        40,
        145,
        { align: 'center' },
      );

      // --- DATOS DEL ESTUDIANTE Y PERÍODO ---
      doc.rect(40, 170, 515, 85).fillAndStroke('#F8FAFC', '#E2E8F0');

      doc.fillColor('#1E293B').fontSize(10).font('Helvetica-Bold');
      doc.text('INFORMACIÓN DE LA MATRÍCULA', 55, 180);

      doc.font('Helvetica').fontSize(9).fillColor('#334155');
      doc.text(`Identificador de Matrícula:`, 55, 200);
      doc.font('Helvetica-Bold').text(`#${data.matriculaId}`, 190, 200);

      doc.font('Helvetica').text(`ID de Estudiante:`, 55, 215);
      doc.font('Helvetica-Bold').text(`${data.estudianteId}`, 190, 215);

      doc.font('Helvetica').text(`Nombre / Referencia:`, 55, 230);
      doc.font('Helvetica-Bold').text(
        data.estudianteNombre || `Estudiante ID ${data.estudianteId}`,
        190,
        230,
      );

      doc.font('Helvetica').text(`Período Académico:`, 320, 200);
      doc.font('Helvetica-Bold').text(`${data.periodoAcademico || 'N/A'}`, 430, 200);

      doc.font('Helvetica').text(`Fecha de Matrícula:`, 320, 215);
      doc.font('Helvetica-Bold').text(
        data.fechaMatricula ? String(data.fechaMatricula).substring(0, 10) : fechaEmision,
        430,
        215,
      );

      doc.font('Helvetica').text(`Estado:`, 320, 230);
      const estadoColor =
        (data.estado || '').toLowerCase() === 'activa' ? '#16A34A' : '#DC2626';
      doc.font('Helvetica-Bold').fillColor(estadoColor).text(
        (data.estado || 'ACTIVA').toUpperCase(),
        430,
        230,
      );

      // --- TABLA DE ASIGNATURAS / INSCRIPCIONES ---
      let currentY = 275;
      doc.fillColor('#0F172A').fontSize(11).font('Helvetica-Bold');
      doc.text('PLAN DE ASIGNATURAS INSCRITAS', 40, currentY);

      currentY += 18;
      // Header de la tabla
      doc.rect(40, currentY, 515, 22).fill('#E2E8F0');
      doc.fillColor('#1E293B').fontSize(9).font('Helvetica-Bold');
      doc.text('#', 48, currentY + 6);
      doc.text('Cód. Curso', 75, currentY + 6);
      doc.text('Docente Asignado', 200, currentY + 6);
      doc.text('Grupo', 370, currentY + 6);
      doc.text('Estado', 450, currentY + 6);

      currentY += 22;

      const inscripciones = Array.isArray(data.inscripciones)
        ? data.inscripciones
        : [];

      if (inscripciones.length === 0) {
        doc.rect(40, currentY, 515, 24).fillAndStroke('#FFFFFF', '#E2E8F0');
        doc.fillColor('#64748B').fontSize(9).font('Helvetica-Oblique');
        doc.text(
          'No registra asignaturas inscritas para el presente período.',
          55,
          currentY + 7,
        );
        currentY += 24;
      } else {
        inscripciones.forEach((insc, idx) => {
          const rowBg = idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC';
          doc.rect(40, currentY, 515, 22).fillAndStroke(rowBg, '#E2E8F0');

          doc.fillColor('#334155').fontSize(9).font('Helvetica');
          doc.text(`${idx + 1}`, 48, currentY + 6);
          doc.text(`CURSO-${insc.cursoId || 'N/A'}`, 75, currentY + 6);
          doc.text(
            insc.docenteNombre || `Docente ID ${insc.docenteId || 'N/A'}`,
            200,
            currentY + 6,
          );
          doc.text(`${insc.grupo || 'G1'}`, 370, currentY + 6);
          doc.font('Helvetica-Bold').text(
            `${(insc.estado || 'activa').toUpperCase()}`,
            450,
            currentY + 6,
          );
          currentY += 22;
        });
      }

      currentY += 20;

      // --- NOTAS LEGALES Y SEGURIDAD ---
      doc.rect(40, currentY, 515, 55).fillAndStroke('#F1F5F9', '#CBD5E1');
      doc.fillColor('#475569').fontSize(8).font('Helvetica-Bold');
      doc.text('VALIDEZ Y VERIFICACIÓN DIGITAL', 50, currentY + 8);
      doc.font('Helvetica').fontSize(7.5).fillColor('#64748B');
      doc.text(
        'Este documento es emitido de forma automatizada por el Microservicio de Reportes de NexusEdu. ' +
          'Posee firma y sello electrónico verificable en el sistema central mediante el código hash:',
        50,
        currentY + 22,
        { width: 495 },
      );

      const verificationHash = crypto
        .createHash('sha256')
        .update(`${data.matriculaId}-${data.estudianteId}-${folio}-${Date.now()}`)
        .digest('hex');

      doc.font('Courier').fontSize(7).fillColor('#0F172A');
      doc.text(`HASH: ${verificationHash}`, 50, currentY + 42);

      // --- PIE DE PÁGINA / FIRMAS ---
      const footerY = 670;
      doc.strokeColor('#94A3B8').lineWidth(1);
      doc.moveTo(80, footerY).lineTo(230, footerY).stroke();
      doc.moveTo(330, footerY).lineTo(480, footerY).stroke();

      doc.fillColor('#334155').fontSize(9).font('Helvetica-Bold');
      doc.text('SECRETARÍA ACADÉMICA', 80, footerY + 6, {
        width: 150,
        align: 'center',
      });
      doc.text('SISTEMA AUTOMATIZADO NEXUSEDU', 330, footerY + 6, {
        width: 150,
        align: 'center',
      });

      doc.fontSize(8).font('Helvetica').fillColor('#94A3B8');
      doc.text(`Expedido el ${fechaEmision}`, 40, 750, {
        align: 'center',
        width: 515,
      });

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}

/**
 * Genera el Boletín de Calificaciones en formato PDF (Buffer).
 */
function generateBoletinCalificacionesPdf(data) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: 'A4',
        margin: 40,
        info: {
          Title: `Boletín de Calificaciones #${data.matriculaId}`,
          Author: 'NexusEdu - Microservicio de Reportes',
        },
      });

      const buffers = [];
      doc.on('data', (chunk) => buffers.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(buffers)));
      doc.on('error', (err) => reject(err));

      // Header
      doc.rect(40, 40, 515, 60).fill('#047857'); // Verde institucional
      doc.fillColor('#FFFFFF').fontSize(18).font('Helvetica-Bold');
      doc.text('NEXUS EDU - BOLETÍN DE CALIFICACIONES', 55, 52);
      doc.fontSize(9).font('Helvetica');
      doc.text('INFORME ACADÉMICO INDIVIDUAL DE RENDIMIENTO', 55, 75);

      // Datos
      doc.rect(40, 115, 515, 50).fillAndStroke('#F0FDF4', '#BBF7D0');
      doc.fillColor('#14532D').fontSize(9).font('Helvetica-Bold');
      doc.text(`Estudiante ID: ${data.estudianteId}`, 55, 125);
      doc.text(`Período: ${data.periodoAcademico || 'Actual'}`, 250, 125);
      doc.text(`Matrícula ID: #${data.matriculaId}`, 400, 125);

      let currentY = 185;
      doc.fillColor('#0F172A').fontSize(11).font('Helvetica-Bold');
      doc.text('DETALLE DE NOTAS Y EVALUACIONES', 40, currentY);

      currentY += 18;
      doc.rect(40, currentY, 515, 20).fill('#DCFCE7');
      doc.fillColor('#166534').fontSize(9).font('Helvetica-Bold');
      doc.text('Asignatura / Curso', 50, currentY + 5);
      doc.text('Corte', 220, currentY + 5);
      doc.text('Actividad', 320, currentY + 5);
      doc.text('Nota', 480, currentY + 5);

      currentY += 20;

      const notas = Array.isArray(data.calificaciones)
        ? data.calificaciones
        : [];
      let suma = 0;

      if (notas.length === 0) {
        doc.rect(40, currentY, 515, 24).fillAndStroke('#FFFFFF', '#E2E8F0');
        doc.fillColor('#64748B').fontSize(9).font('Helvetica-Oblique');
        doc.text('No hay notas registradas todavía.', 50, currentY + 7);
        currentY += 24;
      } else {
        notas.forEach((n, idx) => {
          const valor = Number(n.valor) || 0;
          suma += valor;
          const bg = idx % 2 === 0 ? '#FFFFFF' : '#F9FAFB';
          doc.rect(40, currentY, 515, 20).fillAndStroke(bg, '#E2E8F0');
          doc.fillColor('#1F2937').fontSize(9).font('Helvetica');
          doc.text(`Curso #${n.cursoId || n.inscripcionId || '-'}`, 50, currentY + 5);
          doc.text(`${n.corteNombre || 'Corte 1'}`, 220, currentY + 5);
          doc.text(`${n.actividadNombre || 'General'}`, 320, currentY + 5);
          doc.font('Helvetica-Bold').text(`${valor.toFixed(1)}`, 480, currentY + 5);
          currentY += 20;
        });
      }

      currentY += 15;
      const promedio = notas.length > 0 ? (suma / notas.length).toFixed(2) : '0.00';
      doc.rect(40, currentY, 515, 30).fill('#F0FDF4');
      doc.fillColor('#166534').fontSize(11).font('Helvetica-Bold');
      doc.text(`PROMEDIO PONDERADO ACUMULADO: ${promedio} / 5.00`, 55, currentY + 9);

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}

module.exports = {
  generateMatriculaPdf,
  generateBoletinCalificacionesPdf,
};
