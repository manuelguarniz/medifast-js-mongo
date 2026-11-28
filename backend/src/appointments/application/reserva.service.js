import * as citas from '../infrastructure/persistence/cita.repository.js';
import * as usuarios from '../../users/infrastructure/persistence/usuario.repository.js';
import { siguiente } from '../../shared/infrastructure/persistence/contador.repository.js';
import { INDICE_RN01, INDICE_RN09, indiceViolado } from '../domain/model/cita.model.js';
import { ESTADOS_CITA, TIPOS_CITA } from '../domain/model/estados.js';
import {
  bloquesDelDia,
  bloquesNecesarios,
  buscarInicios,
  calendario,
  marcarBloques,
  primerDiaDeAtencion,
  rangoReserva,
  seleccionarConsecutivos,
} from '../domain/model/disponibilidad.js';
import { citaDto } from '../domain/dto/cita.dto.js';
import { contextoParaReservar, preciosPorMedico, tarifa } from '../../catalogs/application/catalogo.service.js';
import { medicoResumenDto } from '../../catalogs/domain/dto/medico-resumen.dto.js';
import { vencerReservas } from './vencimiento.service.js';
import { AppError, conflict, notFound } from '../../shared/domain/exception/errores.js';
import { esFechaValida, fechaLima, horaLima, instante } from '../../shared/domain/model/fechas.js';
import logger from '../../shared/infrastructure/logging/logger.js';

const HORARIO_NO_DISPONIBLE = 'Horario no disponible, elija otro.';
const FUERA_DE_RANGO = 'La fecha está fuera del rango permitido para reservar.';

/** RN-02: CONTROL si el paciente tiene alguna cita ATENDIDA con el médico; si no, NUEVO. */
export async function detectarTipo(pacienteId, medicoId) {
  return (await citas.existeAtendida(pacienteId, medicoId)) ? TIPOS_CITA.CONTROL : TIPOS_CITA.NUEVO;
}

async function requirePaciente(pacienteId) {
  const paciente = await usuarios.buscarPaciente(pacienteId);
  if (!paciente) throw notFound('No se encontró el paciente.');
  return paciente;
}

/** Bloques del día marcados (libres, ocupados por citas activas o bloqueados). */
async function bloquesMarcados(medico, consultorio, fecha) {
  const bloques = bloquesDelDia(medico.perfilMedico.horarioSemanal, fecha, consultorio.minutosBloque);
  const activas = await citas.slotsActivosDelDia(medico._id, fecha);
  const horasOcupadas = activas.flatMap((c) => c.slots.map((s) => horaLima(s)));
  return marcarBloques(bloques, fecha, medico.perfilMedico.bloqueos, horasOcupadas);
}

/** RF05: disponibilidad de una fecha con el médico elegido (P2). */
export async function disponibilidad(pacienteId, medicoId, fechaPedida) {
  await requirePaciente(pacienteId);
  const { medico, consultorio } = await contextoParaReservar(medicoId);
  await vencerReservas();
  const { fechaMin, fechaMax } = rangoReserva(consultorio, fechaLima());
  const fecha =
    esFechaValida(fechaPedida) && fechaPedida >= fechaMin && fechaPedida <= fechaMax
      ? fechaPedida
      : primerDiaDeAtencion(medico.perfilMedico, fechaMin, fechaMax);

  const tipo = await detectarTipo(pacienteId, medico._id);
  const { duracionMin, precio } = tarifa(medico, tipo);
  const cantidad = bloquesNecesarios(duracionMin, consultorio.minutosBloque);
  const bloques = await bloquesMarcados(medico, consultorio, fecha);
  const activa = await citas.activaDePaciente(pacienteId);

  return {
    tipoCita: tipo,
    duracionMin,
    precio,
    cantidadBloques: cantidad,
    fechaMin,
    fechaMax,
    fecha,
    inicios: buscarInicios(
      bloques.filter((b) => b.libre),
      cantidad,
    ),
    bloques,
    ...calendario(medico.perfilMedico),
    medico: medicoResumenDto(medico),
    // La cita activa puede ser con otro médico (RN-09 es por paciente): su precio sale de su propio médico.
    citaActiva: activa ? citaDto(activa, { precioTarifa: await preciosPorMedico()(activa.medicoId, activa.tipoCita) }) : null,
  };
}

async function citaActivaConflict(pacienteId) {
  const activa = await citas.idActivaDePaciente(pacienteId);
  return conflict('Ya tienes una cita activa. Solo puedes tener una a la vez.', {
    code: 'CITA_ACTIVA',
    data: { citaId: activa ? String(activa._id) : null },
  });
}

/** RF01: crea la cita PENDIENTE_PAGO con el médico elegido y un apartado de 15 min (RN-01, RN-02, RN-04, RN-09). */
export async function reservar(pacienteId, medicoId, fecha, horaInicio, ahora = new Date()) {
  const paciente = await requirePaciente(pacienteId);
  const { medico, consultorio } = await contextoParaReservar(medicoId);
  await vencerReservas(ahora);
  if (await citas.existeActivaDePaciente(pacienteId)) throw await citaActivaConflict(pacienteId);

  const { fechaMin, fechaMax } = rangoReserva(consultorio, fechaLima(ahora));
  if (!esFechaValida(fecha) || fecha < fechaMin || fecha > fechaMax) {
    throw new AppError(400, FUERA_DE_RANGO, { code: 'FUERA_DE_RANGO' });
  }

  const tipo = await detectarTipo(pacienteId, medico._id);
  const { duracionMin, precio } = tarifa(medico, tipo);
  const cantidad = bloquesNecesarios(duracionMin, consultorio.minutosBloque);
  const libres = (await bloquesMarcados(medico, consultorio, fecha)).filter((b) => b.libre);
  const seleccion = seleccionarConsecutivos(libres, libres.findIndex((b) => b.horaInicio === horaInicio), cantidad);
  if (!seleccion.length) throw conflict(HORARIO_NO_DISPONIBLE, { code: 'HORARIO_NO_DISPONIBLE' });

  try {
    const cita = await citas.crear({
      numero: await siguiente('cita'),
      pacienteId: paciente._id,
      medicoId: medico._id,
      tipoCita: tipo,
      estado: ESTADOS_CITA.PENDIENTE_PAGO,
      fecha,
      horaInicio: seleccion[0].horaInicio,
      horaFin: seleccion.at(-1).horaFin,
      inicio: instante(fecha, seleccion[0].horaInicio),
      slots: seleccion.map((b) => instante(fecha, b.horaInicio)),
      expiraEn: new Date(ahora.getTime() + consultorio.minutosApartado * 60_000),
      paciente: {
        nombres: paciente.nombres,
        apellidos: paciente.apellidos,
        tipoDocumento: paciente.tipoDocumento,
        numeroDocumento: paciente.numeroDocumento,
      },
      medico: { nombres: medico.nombres, apellidos: medico.apellidos, especialidad: medico.perfilMedico.especialidad },
    });
    logger.auditoria('RESERVA', `cita=${cita.numero}`);
    return citaDto(cita, { ahora, precioTarifa: precio });
  } catch (error) {
    const indice = indiceViolado(error);
    if (indice === INDICE_RN09) throw await citaActivaConflict(pacienteId);
    if (indice === INDICE_RN01) throw conflict(HORARIO_NO_DISPONIBLE, { code: 'HORARIO_NO_DISPONIBLE' });
    throw error;
  }
}
