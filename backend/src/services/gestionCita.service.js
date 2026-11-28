import Cita from '../models/Cita.js';
import Usuario from '../models/Usuario.js';
import { CANCELADA_POR, ESTADOS_CITA, ESTADOS_PAGO } from '../models/enums.js';
import { contextoDeMedico } from './consultorio.service.js';
import { citaDto } from './citaVista.js';
import { vencerReservas } from '../jobs/vencimientoReservas.js';
import { badRequest, conflict, forbidden, notFound, SIN_ACCIONES } from '../utils/errores.js';
import { esFechaValida, fechaLima, lunesDe, sumarDias } from '../utils/fechas.js';
import logger from '../utils/logger.js';

const { PENDIENTE_PAGO, PROGRAMADA, ATENDIDA, NO_ASISTIO, CANCELADA } = ESTADOS_CITA;

/** Período de la agenda: el día o la semana (lunes a domingo) de la fecha. */
export function periodoAgenda(vista, fecha) {
  return vista === 'semana' ? { desde: lunesDe(fecha), hasta: sumarDias(lunesDe(fecha), 6) } : { desde: fecha, hasta: fecha };
}

/** RF04: agenda del día o de la semana con filtro de estado e indicadores del período (P7). */
export async function agenda(medicoId, { vista, fecha, estado }) {
  await vencerReservas();
  const vistaOk = vista === 'semana' ? 'semana' : 'dia';
  const fechaOk = esFechaValida(fecha) ? fecha : fechaLima();
  const estadoOk = Object.values(ESTADOS_CITA).includes(estado) ? estado : null;
  const { desde, hasta } = periodoAgenda(vistaOk, fechaOk);
  const { medico } = await contextoDeMedico(medicoId);

  const periodo = await Cita.find({ medicoId, fecha: { $gte: desde, $lte: hasta } }).sort({ fecha: 1, horaInicio: 1 });
  const contar = (cond) => periodo.filter(cond).length;
  return {
    vista: vistaOk,
    fecha: fechaOk,
    estado: estadoOk,
    desde,
    hasta,
    hoy: fechaLima(),
    citas: periodo.filter((c) => !estadoOk || c.estado === estadoOk).map((c) => citaDto(c)),
    indicadores: {
      total: periodo.length,
      // "Por validar" cuenta solo los pagos que el médico aún puede validar o rechazar (RF13).
      porValidar: contar((c) => c.estado === PROGRAMADA && c.pago?.estado === ESTADOS_PAGO.POR_VALIDAR),
      programadas: contar((c) => c.estado === PROGRAMADA),
      atendidas: contar((c) => c.estado === ATENDIDA),
    },
    horarioSemanal: medico.perfilMedico.horarioSemanal,
  };
}

/** RF12: el médico solo opera sobre sus propias citas. */
async function citaDelMedico(citaId, medicoId) {
  const cita = await Cita.findById(citaId);
  if (!cita) throw notFound('No se encontró la cita.');
  if (String(cita.medicoId) !== String(medicoId)) throw forbidden('La cita no pertenece al médico autenticado.');
  return cita;
}

const iniciada = (cita, ahora = new Date()) => cita.inicio <= ahora;

/** Acciones que permite el estado actual (botones de P8). */
function acciones(cita, ahora = new Date()) {
  const porValidar = cita.estado === PROGRAMADA && cita.pago?.estado === ESTADOS_PAGO.POR_VALIDAR;
  const asistencia = cita.estado === PROGRAMADA && iniciada(cita, ahora);
  return {
    validar: porValidar,
    rechazar: porValidar,
    atendida: asistencia && cita.pago?.estado === ESTADOS_PAGO.VALIDADO,
    noAsistio: asistencia,
    cancelar: cita.estado === PENDIENTE_PAGO || cita.estado === PROGRAMADA,
  };
}

/** P8: datos de la cita, contacto del paciente y acciones disponibles. */
export async function detalle(citaId, medicoId) {
  const cita = await citaDelMedico(citaId, medicoId);
  const { medico } = await contextoDeMedico(medicoId);
  const precio = medico.perfilMedico.tarifas.find((t) => t.tipoCita === cita.tipoCita)?.precio;
  const paciente = await Usuario.findById(cita.pacienteId, { 'perfilPaciente.celular': 1, 'perfilPaciente.correo': 1 }).lean();
  return {
    ...citaDto(cita, { precioTarifa: precio }),
    contacto: { celular: paciente?.perfilPaciente?.celular, correo: paciente?.perfilPaciente?.correo },
    iniciada: iniciada(cita),
    acciones: acciones(cita),
  };
}

function motivo(observacion) {
  const texto = String(observacion ?? '').trim();
  if (!texto) throw badRequest('Ingresa el motivo.', { errors: { observacion: 'Ingresa el motivo.' } });
  if (texto.length > 500) {
    throw badRequest('El motivo no puede superar los 500 caracteres.', { errors: { observacion: 'El motivo no puede superar los 500 caracteres.' } });
  }
  return texto;
}

/** Actualización condicional: si el filtro (estado de origen) ya no coincide, la acción no aplica (RN-05). */
async function transicion(cita, filtro, cambios, evento) {
  const actualizada = await Cita.findOneAndUpdate({ _id: cita._id, ...filtro }, cambios, { new: true });
  if (!actualizada) throw conflict(SIN_ACCIONES);
  logger.auditoria(evento, `cita=${actualizada.numero}`);
  return citaDto(actualizada);
}

const cancelacion = (observacion) => ({
  estado: CANCELADA,
  activa: false,
  observacion,
  canceladaPor: CANCELADA_POR.MEDICO,
});

/** RF13: valida un pago POR_VALIDAR de una cita PROGRAMADA. */
export async function validarPago(citaId, medicoId) {
  const cita = await citaDelMedico(citaId, medicoId);
  return transicion(
    cita,
    { estado: PROGRAMADA, 'pago.estado': ESTADOS_PAGO.POR_VALIDAR },
    { $set: { 'pago.estado': ESTADOS_PAGO.VALIDADO, 'pago.validadoEn': new Date() } },
    'PAGO_VALIDADO',
  );
}

/** RF13 / RN-07: rechazar = pago RECHAZADO + cita CANCELADA con observación, en una sola escritura. */
export async function rechazarPago(citaId, medicoId, observacion) {
  const texto = motivo(observacion);
  const cita = await citaDelMedico(citaId, medicoId);
  return transicion(
    cita,
    { estado: PROGRAMADA, 'pago.estado': ESTADOS_PAGO.POR_VALIDAR },
    { $set: { 'pago.estado': ESTADOS_PAGO.RECHAZADO, ...cancelacion(texto) } },
    'PAGO_RECHAZADO',
  );
}

/** RF08 / RN-07 / RN-14: atendida exige pago VALIDADO y que la hora de inicio haya llegado. */
export async function marcarAtendida(citaId, medicoId) {
  const cita = await citaDelMedico(citaId, medicoId);
  if (cita.estado !== PROGRAMADA) throw conflict(SIN_ACCIONES);
  if (!iniciada(cita)) throw conflict('La cita aún no empieza.');
  if (cita.pago?.estado !== ESTADOS_PAGO.VALIDADO) {
    throw conflict('Valida el pago antes de marcar la cita como atendida.', { code: 'PAGO_NO_VALIDADO' });
  }
  return transicion(
    cita,
    { estado: PROGRAMADA, 'pago.estado': ESTADOS_PAGO.VALIDADO, inicio: { $lte: new Date() } },
    { $set: { estado: ATENDIDA, activa: false } },
    'ASISTENCIA_ATENDIDA',
  );
}

/** RF08 / RN-14: no asistió (no exige el pago validado). */
export async function marcarNoAsistio(citaId, medicoId) {
  const cita = await citaDelMedico(citaId, medicoId);
  if (cita.estado !== PROGRAMADA) throw conflict(SIN_ACCIONES);
  if (!iniciada(cita)) throw conflict('La cita aún no empieza.');
  return transicion(
    cita,
    { estado: PROGRAMADA, inicio: { $lte: new Date() } },
    { $set: { estado: NO_ASISTIO, activa: false } },
    'ASISTENCIA_NO_ASISTIO',
  );
}

/** RF14 / RN-13: cancela una cita activa con observación obligatoria y libera sus bloques. */
export async function cancelar(citaId, medicoId, observacion) {
  const texto = motivo(observacion);
  const cita = await citaDelMedico(citaId, medicoId);
  return transicion(cita, { estado: { $in: [PENDIENTE_PAGO, PROGRAMADA] } }, { $set: cancelacion(texto) }, 'CANCELACION');
}
