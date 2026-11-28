import mongoose from 'mongoose';
import Cita from '../../domain/model/cita.model.js';
import { CANCELADA_POR, ESTADOS_CITA } from '../../domain/model/estados.js';

/** Acceso a la colección `citas`. Las transiciones de estado son actualizaciones condicionales atómicas (RN-05). */

const oid = (id) => new mongoose.Types.ObjectId(String(id));

export const crear = (datos) => Cita.create(datos);
export const buscarPorId = (id) => (mongoose.isValidObjectId(id) ? Cita.findById(id) : null);

// Cita activa del paciente (RN-09)
export const activaDePaciente = (pacienteId) => Cita.findOne({ pacienteId, activa: true });
export const idActivaDePaciente = (pacienteId) => Cita.findOne({ pacienteId, activa: true }, { _id: 1 });
export const existeActivaDePaciente = (pacienteId) => Cita.exists({ pacienteId, activa: true });

/** RN-02: ¿el paciente tiene alguna cita ATENDIDA con el médico? */
export const existeAtendida = (pacienteId, medicoId) => Cita.exists({ pacienteId, medicoId, estado: ESTADOS_CITA.ATENDIDA });

/** Slots ocupados por citas activas de un médico en una fecha (RN-01). */
export const slotsActivosDelDia = (medicoId, fecha) => Cita.find({ medicoId, fecha, activa: true }, { slots: 1 }).lean();

/** Citas de un médico en un rango de fechas, en orden de agenda. */
export const delMedicoEnPeriodo = (medicoId, desde, hasta) =>
  Cita.find({ medicoId, fecha: { $gte: desde, $lte: hasta } }).sort({ fecha: 1, horaInicio: 1 });

/** Historial del paciente, de la más reciente a la más antigua, sin la cita excluida. */
export function historialDePaciente(pacienteId, excluirId) {
  const filtro = { pacienteId, ...(excluirId ? { _id: { $ne: excluirId } } : {}) };
  return {
    contar: () => Cita.countDocuments(filtro),
    pagina: (inicio, cantidad) => Cita.find(filtro).sort({ inicio: -1 }).skip(inicio).limit(cantidad),
  };
}

/** Aplica `cambios` solo si la cita sigue cumpliendo `condicion`; devuelve null si no (otro proceso ganó). */
export const transicionar = (id, condicion, cambios) =>
  Cita.findOneAndUpdate({ _id: id, ...condicion }, cambios, { new: true, runValidators: true });

/** RF16: cancela las PENDIENTE_PAGO vencidas; `activa: false` libera horario y paciente (RN-01, RN-09). */
export const cancelarVencidas = (ahora, observacion) =>
  Cita.updateMany(
    { estado: ESTADOS_CITA.PENDIENTE_PAGO, expiraEn: { $lte: ahora } },
    { $set: { estado: ESTADOS_CITA.CANCELADA, activa: false, canceladaPor: CANCELADA_POR.SISTEMA, observacion } },
  );

/** Mantiene al día la copia del nombre del paciente en sus citas (decisión D7). */
export const actualizarNombrePaciente = (pacienteId, nombres, apellidos) =>
  Cita.updateMany({ pacienteId }, { $set: { 'paciente.nombres': nombres, 'paciente.apellidos': apellidos } });

// Reportes (RF09)
export const filtroReporteCitas = (medicoId, desde, hasta, estado) => ({
  medicoId: oid(medicoId),
  fecha: { $gte: desde, $lte: hasta },
  ...(estado ? { estado } : {}),
});
export const filtroPagosValidados = (medicoId, desdeInstante, hastaInstante, estadoValidado) => ({
  medicoId: oid(medicoId),
  'pago.estado': estadoValidado,
  'pago.validadoEn': { $gte: desdeInstante, $lt: hastaInstante },
});
export const contarPorEstado = (filtro) => Cita.aggregate([{ $match: filtro }, { $group: { _id: '$estado', cantidad: { $sum: 1 } } }]);
export const resumenPagos = async (filtro) =>
  (await Cita.aggregate([{ $match: filtro }, { $group: { _id: null, cantidad: { $sum: 1 }, total: { $sum: '$pago.monto' } } }]))[0];
export const listar = (filtro, orden, inicio, cantidad) => Cita.find(filtro).sort(orden).skip(inicio).limit(cantidad);
