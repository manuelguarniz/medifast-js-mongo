import Cita, { INDICE_RN01, INDICE_RN09, indiceViolado } from '../models/Cita.js';
import Usuario from '../models/Usuario.js';
import { siguiente } from '../models/Contador.js';
import { ESTADOS_CITA, ROLES, TIPOS_CITA } from '../models/enums.js';
import { contextoParaReservar, medicoResumen, preciosPorMedico, tarifa } from './consultorio.service.js';
import {
  bloquesDelDia,
  bloquesNecesarios,
  buscarInicios,
  marcarBloques,
  seleccionarConsecutivos,
} from './disponibilidad.js';
import { citaDto } from './citaVista.js';
import { vencerReservas } from '../jobs/vencimientoReservas.js';
import { AppError, conflict, forbidden, notFound } from '../utils/errores.js';
import { diaSemana, esFechaValida, fechaLima, horaLima, instante, sumarDias } from '../utils/fechas.js';
import { paginar } from '../utils/paginacion.js';
import logger from '../utils/logger.js';

const HORARIO_NO_DISPONIBLE = 'Horario no disponible, elija otro.';
const FUERA_DE_RANGO = 'La fecha está fuera del rango permitido para reservar.';

/** RN-06: rango de fechas reservables (desde mañana hasta 30 días). */
export function rangoReserva(consultorio, hoy = fechaLima()) {
  return {
    fechaMin: sumarDias(hoy, consultorio.diasAnticipacionMin),
    fechaMax: sumarDias(hoy, consultorio.diasAnticipacionMax),
  };
}

/** RN-02: CONTROL si el paciente tiene alguna cita ATENDIDA con el médico; si no, NUEVO. */
export async function detectarTipo(pacienteId, medicoId) {
  const atendida = await Cita.exists({ pacienteId, medicoId, estado: ESTADOS_CITA.ATENDIDA });
  return atendida ? TIPOS_CITA.CONTROL : TIPOS_CITA.NUEVO;
}

async function requirePaciente(pacienteId) {
  const paciente = await Usuario.findOne({ _id: pacienteId, rol: ROLES.PACIENTE });
  if (!paciente) throw notFound('No se encontró el paciente.');
  return paciente;
}

/** Bloques del día marcados (libres, ocupados por citas activas o bloqueados). */
async function bloquesMarcados(medico, consultorio, fecha) {
  const bloques = bloquesDelDia(medico.perfilMedico.horarioSemanal, fecha, consultorio.minutosBloque);
  const activas = await Cita.find({ medicoId: medico._id, fecha, activa: true }, { slots: 1 }).lean();
  const horasOcupadas = activas.flatMap((c) => c.slots.map((s) => horaLima(s)));
  return marcarBloques(bloques, fecha, medico.perfilMedico.bloqueos, horasOcupadas);
}

/** Días de la semana con atención y fechas bloqueadas todo el día, para el calendario de P2. */
function calendario(medico) {
  return {
    diasAtencion: [...new Set(medico.perfilMedico.horarioSemanal.map((t) => t.diaSemana))].sort(),
    fechasBloqueadas: medico.perfilMedico.bloqueos.filter((b) => !b.horaInicio || !b.horaFin).map((b) => b.fecha),
  };
}

/** Primera fecha del rango en que el médico atiende y no está bloqueado todo el día; si no hay, fechaMin. */
export function primerDiaDeAtencion(medico, fechaMin, fechaMax) {
  const { diasAtencion, fechasBloqueadas } = calendario(medico);
  for (let f = fechaMin; f <= fechaMax; f = sumarDias(f, 1)) {
    if (diasAtencion.includes(diaSemana(f)) && !fechasBloqueadas.includes(f)) return f;
  }
  return fechaMin;
}

/** RF05: disponibilidad de una fecha con el médico elegido (P2). */
export async function disponibilidad(pacienteId, medicoId, fechaPedida) {
  await requirePaciente(pacienteId);
  const { medico, consultorio } = await contextoParaReservar(medicoId);
  await vencerReservas();
  const { fechaMin, fechaMax } = rangoReserva(consultorio);
  const fecha =
    esFechaValida(fechaPedida) && fechaPedida >= fechaMin && fechaPedida <= fechaMax
      ? fechaPedida
      : primerDiaDeAtencion(medico, fechaMin, fechaMax);

  const tipo = await detectarTipo(pacienteId, medico._id);
  const { duracionMin, precio } = tarifa(medico, tipo);
  const cantidad = bloquesNecesarios(duracionMin, consultorio.minutosBloque);
  const bloques = await bloquesMarcados(medico, consultorio, fecha);
  const inicios = buscarInicios(
    bloques.filter((b) => b.libre),
    cantidad,
  );
  const activa = await Cita.findOne({ pacienteId, activa: true });

  return {
    tipoCita: tipo,
    duracionMin,
    precio,
    cantidadBloques: cantidad,
    fechaMin,
    fechaMax,
    fecha,
    inicios,
    bloques,
    ...calendario(medico),
    medico: medicoResumen(medico),
    // La cita activa puede ser con otro médico (RN-09 es por paciente): su precio sale de su propio médico.
    citaActiva: activa ? citaDto(activa, { precioTarifa: await preciosPorMedico()(activa.medicoId, activa.tipoCita) }) : null,
  };
}

async function citaActivaConflict(pacienteId) {
  const activa = await Cita.findOne({ pacienteId, activa: true }, { _id: 1 });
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
  if (await Cita.exists({ pacienteId, activa: true })) throw await citaActivaConflict(pacienteId);

  const { fechaMin, fechaMax } = rangoReserva(consultorio, fechaLima(ahora));
  if (!esFechaValida(fecha) || fecha < fechaMin || fecha > fechaMax) {
    throw new AppError(400, FUERA_DE_RANGO, { code: 'FUERA_DE_RANGO' });
  }

  const tipo = await detectarTipo(pacienteId, medico._id);
  const { duracionMin } = tarifa(medico, tipo);
  const cantidad = bloquesNecesarios(duracionMin, consultorio.minutosBloque);
  const libres = (await bloquesMarcados(medico, consultorio, fecha)).filter((b) => b.libre);
  const seleccion = seleccionarConsecutivos(libres, libres.findIndex((b) => b.horaInicio === horaInicio), cantidad);
  if (!seleccion.length) throw conflict(HORARIO_NO_DISPONIBLE, { code: 'HORARIO_NO_DISPONIBLE' });

  try {
    const cita = await Cita.create({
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
    return citaDto(cita, { ahora, precioTarifa: tarifa(medico, tipo).precio });
  } catch (error) {
    const indice = indiceViolado(error);
    if (indice === INDICE_RN09) throw await citaActivaConflict(pacienteId);
    if (indice === INDICE_RN01) throw conflict(HORARIO_NO_DISPONIBLE, { code: 'HORARIO_NO_DISPONIBLE' });
    throw error;
  }
}

/** RF10: próxima cita (activa) + historial paginado, de la más reciente a la más antigua. */
export async function historial(pacienteId, pagina) {
  await requirePaciente(pacienteId);
  const ahora = new Date();
  const precio = preciosPorMedico();
  const dto = async (c) => citaDto(c, { ahora, precioTarifa: await precio(c.medicoId, c.tipoCita) });

  const activa = await Cita.findOne({ pacienteId, activa: true });
  const activaDto = activa ? await dto(activa) : null;
  const proxima = activaDto && (activa.estado === ESTADOS_CITA.PROGRAMADA || !activaDto.vencida) ? activaDto : null;
  const filtro = { pacienteId, ...(proxima ? { _id: { $ne: activa._id } } : {}) };
  const paginacion = paginar(pagina, await Cita.countDocuments(filtro));
  const filas = paginacion.totalFilas
    ? await Cita.find(filtro).sort({ inicio: -1 }).skip(paginacion.inicio).limit(paginacion.porPagina)
    : [];
  return { proxima, historial: await Promise.all(filas.map(dto)), paginacion };
}

/** Cita del paciente autenticado (P3, P4, P5). */
export async function citaDelPaciente(citaId, pacienteId) {
  const cita = await Cita.findById(citaId);
  if (!cita) throw notFound('No se encontró la cita.');
  if (String(cita.pacienteId) !== String(pacienteId)) throw forbidden('La cita no pertenece al paciente autenticado.');
  return cita;
}

export async function detalleParaPaciente(citaId, pacienteId) {
  const cita = await citaDelPaciente(citaId, pacienteId);
  return citaDto(cita, { precioTarifa: await preciosPorMedico()(cita.medicoId, cita.tipoCita) });
}
