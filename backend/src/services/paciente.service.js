import bcrypt from 'bcryptjs';
import Usuario from '../models/Usuario.js';
import Cita from '../models/Cita.js';
import { ROLES } from '../models/enums.js';
import { AppError, conflict, notFound } from '../utils/errores.js';
import { normalizarDocumento, usuarioPublico } from './auth.service.js';
import logger from '../utils/logger.js';

const COSTE_BCRYPT = 10;
const normalizarEspacios = (t) => String(t ?? '').trim().replace(/\s+/g, ' ');
const normalizarCorreo = (c) => String(c ?? '').trim().toLowerCase();

const documentoDuplicado = () =>
  conflict('Ya existe una cuenta con ese número de documento.', { errors: { numeroDocumento: 'Ya existe una cuenta con ese número de documento.' } });
const correoDuplicado = () =>
  conflict('Ese correo ya está registrado.', { errors: { correo: 'Ese correo ya está registrado.' } });

function traducirDuplicado(error) {
  if (error?.code !== 11000) return error;
  const clave = Object.keys(error.keyPattern ?? {})[0] ?? '';
  if (clave === 'numeroDocumento') return documentoDuplicado();
  if (clave === 'perfilPaciente.correo') return correoDuplicado();
  return error;
}

/** RF02: registra un paciente (documento y correo únicos, RN-12). */
export async function registrar(dto) {
  const numeroDocumento = normalizarDocumento(dto.numeroDocumento);
  const correo = normalizarCorreo(dto.correo);
  if (await Usuario.exists({ numeroDocumento })) throw documentoDuplicado();
  if (await Usuario.exists({ 'perfilPaciente.correo': correo })) throw correoDuplicado();
  try {
    const usuario = await Usuario.create({
      tipoDocumento: dto.tipoDocumento,
      numeroDocumento,
      passwordHash: await bcrypt.hash(dto.contrasena, COSTE_BCRYPT),
      rol: ROLES.PACIENTE,
      nombres: normalizarEspacios(dto.nombres),
      apellidos: normalizarEspacios(dto.apellidos),
      perfilPaciente: { fechaNacimiento: new Date(`${dto.fechaNacimiento}T00:00:00Z`), celular: dto.celular.trim(), correo },
    });
    logger.auditoria('REGISTRO', `documento=${numeroDocumento}`);
    return usuarioPublico(usuario);
  } catch (error) {
    throw traducirDuplicado(error);
  }
}

function perfilDto(usuario) {
  return {
    tipoDocumento: usuario.tipoDocumento,
    numeroDocumento: usuario.numeroDocumento,
    nombres: usuario.nombres,
    apellidos: usuario.apellidos,
    fechaNacimiento: usuario.perfilPaciente.fechaNacimiento.toISOString().slice(0, 10),
    celular: usuario.perfilPaciente.celular,
    correo: usuario.perfilPaciente.correo,
  };
}

async function requirePaciente(id) {
  const usuario = await Usuario.findOne({ _id: id, rol: ROLES.PACIENTE });
  if (!usuario) throw notFound('No se encontró el paciente.');
  return usuario;
}

export async function perfil(id) {
  return perfilDto(await requirePaciente(id));
}

/** RF11: actualiza datos personales; el documento no se edita (RN-12). Refresca el snapshot de sus citas (D7). */
export async function actualizar(id, dto) {
  const usuario = await requirePaciente(id);
  const correo = normalizarCorreo(dto.correo);
  if (await Usuario.exists({ 'perfilPaciente.correo': correo, _id: { $ne: usuario._id } })) throw correoDuplicado();
  usuario.nombres = normalizarEspacios(dto.nombres);
  usuario.apellidos = normalizarEspacios(dto.apellidos);
  usuario.perfilPaciente.fechaNacimiento = new Date(`${dto.fechaNacimiento}T00:00:00Z`);
  usuario.perfilPaciente.celular = dto.celular.trim();
  usuario.perfilPaciente.correo = correo;
  try {
    await usuario.save();
  } catch (error) {
    throw traducirDuplicado(error);
  }
  await Cita.updateMany(
    { pacienteId: usuario._id },
    { $set: { 'paciente.nombres': usuario.nombres, 'paciente.apellidos': usuario.apellidos } },
  );
  logger.auditoria('PERFIL', `id_paciente=${id}`);
  return perfilDto(usuario);
}

/** RF11: cambio de contraseña con la actual. */
export async function cambiarContrasena(id, actual, nueva) {
  const usuario = await Usuario.findById(id).select('+passwordHash');
  if (!usuario) throw notFound('No se encontró el usuario.');
  if (!(await bcrypt.compare(actual ?? '', usuario.passwordHash))) {
    throw new AppError(400, 'La contraseña actual no es correcta.', { errors: { actual: 'La contraseña actual no es correcta.' } });
  }
  usuario.passwordHash = await bcrypt.hash(nueva, COSTE_BCRYPT);
  await usuario.save();
  logger.auditoria('CONTRASENA', `id_usuario=${id}`);
}
