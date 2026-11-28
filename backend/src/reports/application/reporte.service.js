import * as citas from '../../appointments/infrastructure/persistence/cita.repository.js';
import { ESTADOS_CITA } from '../../appointments/domain/model/estados.js';
import { ESTADOS_PAGO } from '../../payments/domain/model/pago.model.js';
import { citaDto } from '../../appointments/domain/dto/cita.dto.js';
import { badRequest } from '../../shared/domain/exception/errores.js';
import { esFechaValida, fechaLima, instante, lunesDe, mesDe, sumarDias } from '../../shared/domain/model/fechas.js';
import { paginar } from '../../shared/domain/dto/paginacion.js';
import { excelCitas, excelPagos } from '../infrastructure/export/excel.exporter.js';

/**
 * Filtros de RF09. Sin fechas se usa el período por defecto (citas: esta semana de lunes a sábado; pagos: este mes).
 * Con fechas inválidas responde 400 con el error bajo el campo, como P9/P10 de medifast.
 */
export function leerRango(desde, hasta, porDefecto) {
  if (!desde && !hasta) return porDefecto;
  const errors = {};
  if (!esFechaValida(desde)) errors.desde = 'Ingresa la fecha.';
  if (!esFechaValida(hasta)) errors.hasta = 'Ingresa la fecha.';
  if (!Object.keys(errors).length && desde > hasta) errors.hasta = 'La fecha final debe ser igual o posterior a la inicial.';
  if (Object.keys(errors).length) throw badRequest('Revisa el rango de fechas.', { errors });
  return { desde, hasta };
}

export const semanaActual = (hoy = fechaLima()) => ({ desde: lunesDe(hoy), hasta: sumarDias(lunesDe(hoy), 5) });
export const mesActual = (hoy = fechaLima()) => mesDe(hoy);

const leerEstado = (estado) => (Object.values(ESTADOS_CITA).includes(estado) ? estado : null);

function filtroCitas(medicoId, { desde, hasta, estado }) {
  return citas.filtroReporteCitas(medicoId, desde, hasta, estado);
}

/** RF09 / P9: citas del período con totales por estado; la tabla se pagina, los indicadores cuentan todo. */
export async function reporteCitas(medicoId, query, { completo = false } = {}) {
  const { desde, hasta } = leerRango(query.desde, query.hasta, semanaActual());
  const estado = leerEstado(query.estado);
  const filtro = filtroCitas(medicoId, { desde, hasta, estado });

  const conteo = await citas.contarPorEstado(filtro);
  const totales = Object.fromEntries(Object.values(ESTADOS_CITA).map((e) => [e, 0]));
  conteo.forEach(({ _id, cantidad }) => (totales[_id] = cantidad));
  const total = Object.values(totales).reduce((a, b) => a + b, 0);

  const paginacion = paginar(completo ? 1 : query.pagina, total, completo ? Math.max(total, 1) : undefined);
  const filas = total
    ? await citas.listar(filtro, { fecha: 1, horaInicio: 1 }, paginacion.inicio, paginacion.porPagina)
    : [];
  const pct = (n) => (total ? Math.round((n * 1000) / total) / 10 : 0);
  return {
    filtros: { desde, hasta, estado },
    total,
    totales,
    porcentajes: {
      atendidas: pct(totales.ATENDIDA),
      canceladas: pct(totales.CANCELADA),
      noAsistieron: pct(totales.NO_ASISTIO),
    },
    filas: filas.map((c) => citaDto(c)),
    paginacion,
  };
}

/** RF09 / P10: pagos VALIDADO cuya fecha de validación cae en el período; cantidad, total y ticket promedio. */
export async function reportePagos(medicoId, query, { completo = false } = {}) {
  const { desde, hasta } = leerRango(query.desde, query.hasta, mesActual());
  const filtro = citas.filtroPagosValidados(
    medicoId,
    instante(desde, '00:00'),
    instante(sumarDias(hasta, 1), '00:00'),
    ESTADOS_PAGO.VALIDADO,
  );
  const resumen = await citas.resumenPagos(filtro);
  const cantidad = resumen?.cantidad ?? 0;
  const totalSoles = resumen?.total ?? 0;
  const paginacion = paginar(completo ? 1 : query.pagina, cantidad, completo ? Math.max(cantidad, 1) : undefined);
  const filas = cantidad
    ? await citas.listar(filtro, { 'pago.validadoEn': 1 }, paginacion.inicio, paginacion.porPagina)
    : [];
  return {
    filtros: { desde, hasta },
    cantidad,
    total: Math.round(totalSoles * 100) / 100,
    ticketPromedio: cantidad ? Math.round((totalSoles / cantidad) * 100) / 100 : 0,
    filas: filas.map((c) => citaDto(c)),
    paginacion,
  };
}

/** Exportación de P9 a .xlsx con los mismos filtros (todas las filas). */
export async function exportarCitas(medicoId, query) {
  const reporte = await reporteCitas(medicoId, query, { completo: true });
  const { desde, hasta } = reporte.filtros;
  return { contenido: Buffer.from(await excelCitas(reporte)), nombre: `reporte-citas_${desde}_${hasta}.xlsx` };
}

/** Exportación de P10 a .xlsx con los mismos filtros (todas las filas). */
export async function exportarPagos(medicoId, query) {
  const reporte = await reportePagos(medicoId, query, { completo: true });
  const { desde, hasta } = reporte.filtros;
  return { contenido: Buffer.from(await excelPagos(reporte)), nombre: `reporte-pagos_${desde}_${hasta}.xlsx` };
}
