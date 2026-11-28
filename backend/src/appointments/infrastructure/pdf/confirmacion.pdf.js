import PDFDocument from 'pdfkit';
import { ESTADO_CITA, ESTADO_PAGO, TIPO_CITA, numeroCita, soles } from '../../domain/model/etiquetas.js';
import { ESTADOS_CITA } from '../../domain/model/estados.js';
import { forbidden } from '../../../shared/domain/exception/errores.js';
import { fechaLima, horaLima } from '../../../shared/domain/model/fechas.js';

const VERDE = '#0d5c4d';
const GRIS = '#64748b';
const BORDE = '#e2e8f0';

const fechaLarga = (fecha) => {
  const texto = new Intl.DateTimeFormat('es-PE', {
    timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  }).format(new Date(`${fecha}T12:00:00Z`));
  return texto.charAt(0).toUpperCase() + texto.slice(1);
};

/** RF15: confirmación en A5 (sin datos clínicos, RN-10); solo citas PROGRAMADA o ATENDIDA. */
export function confirmacionPdf(cita, { consultorio = 'Consultorio Medifast' } = {}) {
  if (![ESTADOS_CITA.PROGRAMADA, ESTADOS_CITA.ATENDIDA].includes(cita.estado)) {
    throw forbidden('La confirmación solo está disponible para citas confirmadas o atendidas.');
  }
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A5', margins: { top: 40, left: 36, right: 36, bottom: 36 } });
    const partes = [];
    doc.on('data', (p) => partes.push(p));
    doc.on('end', () => resolve(Buffer.concat(partes)));
    doc.on('error', reject);

    doc.info.Title = `Confirmación de cita ${numeroCita(cita.numero)}`;
    doc.font('Helvetica-Bold').fontSize(18).fillColor(VERDE).text('MEDIFAST');
    doc.font('Helvetica').fontSize(10).fillColor(GRIS).text(consultorio);
    doc.moveDown(1.5);
    doc.font('Helvetica-Bold').fontSize(15).fillColor('black').text('Confirmación de cita');
    doc.font('Helvetica').fontSize(11).fillColor(GRIS).text(`N.º ${numeroCita(cita.numero)}`);
    doc.moveDown(1);

    const filas = [
      ['Paciente', `${cita.paciente.nombres} ${cita.paciente.apellidos}`],
      ['Médico', `Dr(a). ${cita.medico.nombres} ${cita.medico.apellidos}`],
      ['Especialidad', cita.medico.especialidad],
      ['Fecha', fechaLarga(cita.fecha)],
      ['Hora', `${cita.horaInicio} – ${cita.horaFin}`],
      ['Tipo', TIPO_CITA[cita.tipoCita]],
      ['Monto', soles(cita.pago?.monto)],
      ['Estado de la cita', ESTADO_CITA[cita.estado]],
      ['Estado del pago', cita.pago ? ESTADO_PAGO[cita.pago.estado] : '—'],
    ].filter(([, v]) => v);

    const x = doc.page.margins.left;
    const ancho = doc.page.width - doc.page.margins.left - doc.page.margins.right;
    for (const [etiqueta, valor] of filas) {
      const y = doc.y;
      doc.font('Helvetica').fontSize(10).fillColor(GRIS).text(etiqueta, x, y + 7, { width: ancho * 0.4 });
      doc.font('Helvetica-Bold').fillColor('black').text(valor, x + ancho * 0.4, y + 7, { width: ancho * 0.6 });
      const fin = Math.max(doc.y, y + 22) + 5;
      doc.moveTo(x, fin).lineTo(x + ancho, fin).strokeColor(BORDE).lineWidth(0.5).stroke();
      doc.y = fin;
    }

    doc.moveDown(1.5);
    doc.font('Helvetica').fontSize(9).fillColor(GRIS).text('Te recomendamos llegar entre 15 y 30 minutos antes de tu cita.', x);
    doc.moveDown(2);
    const ahora = new Date();
    doc.fontSize(8).text(
      `Generado el ${fechaLima(ahora)} ${horaLima(ahora)} · Pago simulado con Yape, no se realizó ningún cobro.`,
      x,
      doc.y,
      { align: 'center', width: ancho },
    );
    doc.end();
  });
}
