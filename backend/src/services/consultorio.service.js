import mongoose from 'mongoose';
import Usuario from '../models/Usuario.js';
import Consultorio from '../models/Consultorio.js';
import { ROLES } from '../models/enums.js';
import { AppError, badRequest, notFound } from '../utils/errores.js';
import env from '../config/env.js';

const filtroMedicoActivo = { rol: ROLES.MEDICO, activo: true };

/**
 * Primer médico activo y su consultorio. Lo usa /api/consultorio para los datos generales del consultorio; las
 * reservas siempre indican el médico (contextoDeMedico).
 */
export async function contexto() {
  const medico = await Usuario.findOne(filtroMedicoActivo).sort({ createdAt: 1, _id: 1 });
  if (!medico) throw new AppError(503, 'No hay un médico activo configurado.');
  const consultorio = await Consultorio.findById(medico.perfilMedico.consultorioId);
  if (!consultorio) throw new AppError(503, 'El médico no tiene un consultorio configurado.');
  return { medico, consultorio };
}

/** Médico (activo o no) y su consultorio; para operar sobre citas ya existentes. */
export async function contextoDeMedico(medicoId) {
  if (!mongoose.isValidObjectId(medicoId)) throw notFound('No se encontró el médico.');
  const medico = await Usuario.findOne({ _id: medicoId, rol: ROLES.MEDICO });
  if (!medico) throw notFound('No se encontró el médico.');
  const consultorio = await Consultorio.findById(medico.perfilMedico.consultorioId);
  if (!consultorio) throw new AppError(503, 'El médico no tiene un consultorio configurado.');
  return { medico, consultorio };
}

/** Médico activo elegido por el paciente para reservar (P2). */
export async function contextoParaReservar(medicoId) {
  if (!medicoId) throw badRequest('Selecciona un médico.', { errors: { medicoId: 'Selecciona un médico.' } });
  const contextoMedico = await contextoDeMedico(medicoId);
  if (!contextoMedico.medico.activo) throw notFound('El médico seleccionado no está disponible.');
  return contextoMedico;
}

export function tarifa(medico, tipoCita) {
  const encontrada = medico.perfilMedico.tarifas.find((t) => t.tipoCita === tipoCita);
  if (!encontrada) throw new AppError(500, 'No se encontró la tarifa para el tipo de cita.');
  return encontrada;
}

/** Precio por médico y tipo de cita, con caché por llamada (citas de varios médicos en un mismo listado). */
export function preciosPorMedico() {
  const medicos = new Map();
  return async (medicoId, tipoCita) => {
    const clave = String(medicoId);
    if (!medicos.has(clave)) {
      medicos.set(clave, Usuario.findById(medicoId, { 'perfilMedico.tarifas': 1 }).lean());
    }
    const medico = await medicos.get(clave);
    return medico?.perfilMedico?.tarifas?.find((t) => t.tipoCita === tipoCita)?.precio ?? null;
  };
}

/** Datos públicos de un médico para elegirlo en P2. */
export function medicoResumen(medico) {
  const p = medico.perfilMedico;
  return {
    id: String(medico._id),
    nombres: medico.nombres,
    apellidos: medico.apellidos,
    especialidad: p.especialidad,
    cmp: p.cmp,
    tarifas: p.tarifas.map(({ tipoCita, duracionMin, precio }) => ({ tipoCita, duracionMin, precio })),
    horarioSemanal: p.horarioSemanal.map(({ diaSemana, horaInicio, horaFin }) => ({ diaSemana, horaInicio, horaFin })),
  };
}

/** Especialidades con al menos un médico activo, en orden alfabético. */
export async function especialidades() {
  const filas = await Usuario.aggregate([
    { $match: filtroMedicoActivo },
    { $group: { _id: '$perfilMedico.especialidad', medicos: { $sum: 1 } } },
    { $sort: { _id: 1 } },
  ]);
  return filas.map((f) => ({ nombre: f._id, medicos: f.medicos }));
}

/** Médicos activos, opcionalmente de una especialidad, ordenados por apellido. */
export async function medicos(especialidad) {
  const filtro = { ...filtroMedicoActivo, ...(especialidad ? { 'perfilMedico.especialidad': especialidad } : {}) };
  const lista = await Usuario.find(filtro).sort({ apellidos: 1, nombres: 1 });
  return lista.map(medicoResumen);
}

/** Datos públicos del consultorio. */
export async function info() {
  const { consultorio } = await contexto();
  return {
    consultorio: { nombre: consultorio.nombre, direccion: consultorio.direccion, telefono: consultorio.telefono },
    yapeNumero: env.yapeNumero,
  };
}
