import ExcelJS from 'exceljs';
import { ESTADO_CITA, ESTADO_PAGO, TIPO_CITA, numeroCita } from '../../../appointments/domain/model/etiquetas.js';
import { fechaLima, horaLima } from '../../../shared/domain/model/fechas.js';

const VERDE = 'FF0D5C4D';

function hoja(libro, nombre, titulo, subtitulo, columnas) {
  const ws = libro.addWorksheet(nombre);
  ws.addRow([titulo]).font = { bold: true, size: 14, color: { argb: VERDE } };
  ws.addRow([subtitulo]).font = { color: { argb: 'FF64748B' } };
  ws.addRow([]);
  const cabecera = ws.addRow(columnas.map((c) => c.titulo));
  cabecera.eachCell((celda) => {
    celda.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    celda.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: VERDE } };
  });
  columnas.forEach((c, i) => (ws.getColumn(i + 1).width = c.ancho));
  return ws;
}

const nombrePaciente = (c) => `${c.paciente.nombres} ${c.paciente.apellidos}`;

/** Exportación de P9 a .xlsx (ExcelJS reemplaza a Apache POI). */
export async function excelCitas(reporte) {
  const libro = new ExcelJS.Workbook();
  const { desde, hasta, estado } = reporte.filtros;
  const ws = hoja(libro, 'Citas', 'Reporte de citas', `Del ${desde} al ${hasta} · ${estado ? ESTADO_CITA[estado] : 'Todos los estados'}`, [
    { titulo: 'N.º', ancho: 10 },
    { titulo: 'Fecha', ancho: 12 },
    { titulo: 'Hora', ancho: 14 },
    { titulo: 'Paciente', ancho: 32 },
    { titulo: 'Documento', ancho: 14 },
    { titulo: 'Tipo', ancho: 16 },
    { titulo: 'Estado', ancho: 16 },
    { titulo: 'Pago', ancho: 14 },
    { titulo: 'Observación', ancho: 40 },
  ]);
  reporte.filas.forEach((c) =>
    ws.addRow([
      numeroCita(c.numero),
      c.fecha,
      `${c.horaInicio}–${c.horaFin}`,
      nombrePaciente(c),
      `${c.paciente.tipoDocumento} ${c.paciente.numeroDocumento}`,
      TIPO_CITA[c.tipoCita],
      ESTADO_CITA[c.estado],
      c.estadoPago ? ESTADO_PAGO[c.estadoPago] : '—',
      c.observacion ?? '',
    ]),
  );
  ws.addRow([]);
  ws.addRow(['Total', reporte.total]).font = { bold: true };
  Object.entries(reporte.totales).forEach(([e, n]) => ws.addRow([ESTADO_CITA[e], n]));
  return libro.xlsx.writeBuffer();
}

/** Exportación de P10 a .xlsx. */
export async function excelPagos(reporte) {
  const libro = new ExcelJS.Workbook();
  const { desde, hasta } = reporte.filtros;
  const ws = hoja(libro, 'Pagos', 'Reporte de pagos validados', `Del ${desde} al ${hasta}`, [
    { titulo: 'N.º cita', ancho: 10 },
    { titulo: 'Validado el', ancho: 18 },
    { titulo: 'Paciente', ancho: 32 },
    { titulo: 'Documento', ancho: 14 },
    { titulo: 'Fecha de la cita', ancho: 16 },
    { titulo: 'Tipo', ancho: 16 },
    { titulo: 'N.º operación', ancho: 16 },
    { titulo: 'Monto (S/)', ancho: 12 },
  ]);
  reporte.filas.forEach((c) => {
    const fila = ws.addRow([
      numeroCita(c.numero),
      `${fechaLima(c.pago.validadoEn)} ${horaLima(c.pago.validadoEn)}`,
      nombrePaciente(c),
      `${c.paciente.tipoDocumento} ${c.paciente.numeroDocumento}`,
      c.fecha,
      TIPO_CITA[c.tipoCita],
      c.pago.nroOperacion ?? '—',
      c.pago.monto,
    ]);
    fila.getCell(8).numFmt = '#,##0.00';
  });
  ws.addRow([]);
  ws.addRow(['Cantidad', reporte.cantidad]).font = { bold: true };
  const total = ws.addRow(['Total (S/)', reporte.total]);
  total.font = { bold: true };
  total.getCell(2).numFmt = '#,##0.00';
  ws.addRow(['Ticket promedio (S/)', reporte.ticketPromedio]).getCell(2).numFmt = '#,##0.00';
  return libro.xlsx.writeBuffer();
}
