import Usuario from '../models/Usuario.js';
import Consultorio from '../models/Consultorio.js';
import { ROLES } from '../models/enums.js';
import { AppError } from '../utils/errores.js';
import env from '../config/env.js';

/**
 * La interfaz opera con un médico y un consultorio (supuesto de medifast §3.3); la BD admite varios.
 * Devuelve el primer médico activo y su consultorio.
 */
export async function contexto() {
  const medico = await Usuario.findOne({ rol: ROLES.MEDICO, activo: true }).sort({ createdAt: 1, _id: 1 });
  if (!medico) throw new AppError(503, 'No hay un médico activo configurado.');
  const consultorio = await Consultorio.findById(medico.perfilMedico.consultorioId);
  if (!consultorio) throw new AppError(503, 'El médico no tiene un consultorio configurado.');
  return { medico, consultorio };
}

export async function contextoDeMedico(medicoId) {
  const medico = await Usuario.findOne({ _id: medicoId, rol: ROLES.MEDICO });
  if (!medico) throw new AppError(404, 'No se encontró el médico.');
  const consultorio = await Consultorio.findById(medico.perfilMedico.consultorioId);
  return { medico, consultorio };
}

export function tarifa(medico, tipoCita) {
  const encontrada = medico.perfilMedico.tarifas.find((t) => t.tipoCita === tipoCita);
  if (!encontrada) throw new AppError(500, 'No se encontró la tarifa para el tipo de cita.');
  return encontrada;
}

/** Datos públicos del consultorio y del médico (cabecera, P3, P5). */
export async function info() {
  const { medico, consultorio } = await contexto();
  return {
    consultorio: { nombre: consultorio.nombre, direccion: consultorio.direccion, telefono: consultorio.telefono },
    medico: {
      id: String(medico._id),
      nombres: medico.nombres,
      apellidos: medico.apellidos,
      especialidad: medico.perfilMedico.especialidad,
      cmp: medico.perfilMedico.cmp,
      horarioSemanal: medico.perfilMedico.horarioSemanal,
    },
    yapeNumero: env.yapeNumero,
  };
}
