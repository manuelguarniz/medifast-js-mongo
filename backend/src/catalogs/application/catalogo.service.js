import * as usuarios from '../../users/infrastructure/persistence/usuario.repository.js';
import * as consultorios from '../infrastructure/persistence/consultorio.repository.js';
import { medicoResumenDto } from '../domain/dto/medico-resumen.dto.js';
import { AppError, badRequest, notFound } from '../../shared/domain/exception/errores.js';
import env from '../../shared/infrastructure/config/env.js';

async function conConsultorio(medico) {
  const consultorio = await consultorios.buscarPorId(medico.perfilMedico.consultorioId);
  if (!consultorio) throw new AppError(503, 'El médico no tiene un consultorio configurado.');
  return { medico, consultorio };
}

/** Médico (activo o no) y su consultorio; para operar sobre citas ya existentes. */
export async function contextoDeMedico(medicoId) {
  const medico = await usuarios.buscarMedico(medicoId);
  if (!medico) throw notFound('No se encontró el médico.');
  return conConsultorio(medico);
}

/** Médico activo elegido por el paciente para reservar (P2). */
export async function contextoParaReservar(medicoId) {
  if (!medicoId) throw badRequest('Selecciona un médico.', { errors: { medicoId: 'Selecciona un médico.' } });
  const contexto = await contextoDeMedico(medicoId);
  if (!contexto.medico.activo) throw notFound('El médico seleccionado no está disponible.');
  return contexto;
}

/** Tarifa del médico para un tipo de cita (RN-03). */
export function tarifa(medico, tipoCita) {
  const encontrada = medico.perfilMedico.tarifas.find((t) => t.tipoCita === tipoCita);
  if (!encontrada) throw new AppError(500, 'No se encontró la tarifa para el tipo de cita.');
  return encontrada;
}

/** Precio por médico y tipo de cita, con caché por llamada (listados con citas de varios médicos). */
export function preciosPorMedico() {
  const cache = new Map();
  return async (medicoId, tipoCita) => {
    const clave = String(medicoId);
    if (!cache.has(clave)) cache.set(clave, usuarios.tarifasDeMedico(medicoId));
    const medico = await cache.get(clave);
    return medico?.perfilMedico?.tarifas?.find((t) => t.tipoCita === tipoCita)?.precio ?? null;
  };
}

/** Especialidades con al menos un médico activo, en orden alfabético. */
export async function especialidades() {
  const filas = await usuarios.contarMedicosPorEspecialidad();
  return filas.map((f) => ({ nombre: f._id, medicos: f.medicos }));
}

/** Médicos activos, opcionalmente de una especialidad. */
export async function medicos(especialidad) {
  return (await usuarios.listarMedicosActivos(especialidad)).map(medicoResumenDto);
}

/** Datos públicos del consultorio (el del primer médico activo; la BD admite varios). */
export async function info() {
  const medico = await usuarios.primerMedicoActivo();
  if (!medico) throw new AppError(503, 'No hay un médico activo configurado.');
  const { consultorio } = await conConsultorio(medico);
  return {
    consultorio: { nombre: consultorio.nombre, direccion: consultorio.direccion, telefono: consultorio.telefono },
    yapeNumero: env.yapeNumero,
  };
}
