import mongoose from 'mongoose';
import Usuario from '../../domain/model/usuario.model.js';
import { ROLES } from '../../domain/model/rol.js';

/** Acceso a la colección `usuarios` (pacientes y médicos con su perfil embebido). */

const esId = (id) => mongoose.isValidObjectId(id);
const medicosActivos = { rol: ROLES.MEDICO, activo: true };

export const crear = (datos) => Usuario.create(datos);
export const guardar = (usuario) => usuario.save();

export const buscarPorId = (id) => (esId(id) ? Usuario.findById(id) : null);
export const buscarPorIdConHash = (id) => (esId(id) ? Usuario.findById(id).select('+passwordHash') : null);
export const buscarPorDocumentoConHash = (numeroDocumento) => Usuario.findOne({ numeroDocumento }).select('+passwordHash');
export const existeDocumento = (numeroDocumento) => Usuario.exists({ numeroDocumento });

export const buscarPaciente = (id) => (esId(id) ? Usuario.findOne({ _id: id, rol: ROLES.PACIENTE }) : null);
export const existeCorreoPaciente = (correo, excluirId) =>
  Usuario.exists({ 'perfilPaciente.correo': correo, ...(excluirId ? { _id: { $ne: excluirId } } : {}) });
export const contactoPaciente = (id) =>
  Usuario.findById(id, { 'perfilPaciente.celular': 1, 'perfilPaciente.correo': 1 }).lean();

export const buscarMedico = (id) => (esId(id) ? Usuario.findOne({ _id: id, rol: ROLES.MEDICO }) : null);
export const primerMedicoActivo = () => Usuario.findOne(medicosActivos).sort({ createdAt: 1, _id: 1 });
export const tarifasDeMedico = (id) => Usuario.findById(id, { 'perfilMedico.tarifas': 1 }).lean();

/** Médicos activos, opcionalmente de una especialidad, ordenados por apellido. */
export const listarMedicosActivos = (especialidad) =>
  Usuario.find({ ...medicosActivos, ...(especialidad ? { 'perfilMedico.especialidad': especialidad } : {}) }).sort({
    apellidos: 1,
    nombres: 1,
  });

/** Especialidades con al menos un médico activo y cuántos médicos tiene cada una. */
export const contarMedicosPorEspecialidad = () =>
  Usuario.aggregate([
    { $match: medicosActivos },
    { $group: { _id: '$perfilMedico.especialidad', medicos: { $sum: 1 } } },
    { $sort: { _id: 1 } },
  ]);
