import bcrypt from 'bcryptjs';
import * as usuarios from '../infrastructure/persistence/usuario.repository.js';
import * as citas from '../../appointments/infrastructure/persistence/cita.repository.js';
import { normalizarCorreo, normalizarEspacios } from '../domain/model/normalizacion.js';
import { correoDuplicado, traducirDuplicado } from '../domain/model/errores-usuario.js';
import { perfilDto } from '../domain/dto/perfil.dto.js';
import { AppError, notFound } from '../../shared/domain/exception/errores.js';
import logger from '../../shared/infrastructure/logging/logger.js';

const COSTE_BCRYPT = 10;

async function requirePaciente(id) {
  const usuario = await usuarios.buscarPaciente(id);
  if (!usuario) throw notFound('No se encontró el paciente.');
  return usuario;
}

export async function perfil(id) {
  return perfilDto(await requirePaciente(id));
}

/** RF11: actualiza datos personales; el documento no se edita (RN-12). Refresca la copia del nombre en sus citas (D7). */
export async function actualizar(id, dto) {
  const usuario = await requirePaciente(id);
  const correo = normalizarCorreo(dto.correo);
  if (await usuarios.existeCorreoPaciente(correo, usuario._id)) throw correoDuplicado();
  usuario.nombres = normalizarEspacios(dto.nombres);
  usuario.apellidos = normalizarEspacios(dto.apellidos);
  usuario.perfilPaciente.fechaNacimiento = new Date(`${dto.fechaNacimiento}T00:00:00Z`);
  usuario.perfilPaciente.celular = dto.celular.trim();
  usuario.perfilPaciente.correo = correo;
  try {
    await usuarios.guardar(usuario);
  } catch (error) {
    throw traducirDuplicado(error);
  }
  await citas.actualizarNombrePaciente(usuario._id, usuario.nombres, usuario.apellidos);
  logger.auditoria('PERFIL', `id_paciente=${id}`);
  return perfilDto(usuario);
}

/** RF11: cambio de contraseña con la actual. */
export async function cambiarContrasena(id, actual, nueva) {
  const usuario = await usuarios.buscarPorIdConHash(id);
  if (!usuario) throw notFound('No se encontró el usuario.');
  if (!(await bcrypt.compare(actual ?? '', usuario.passwordHash))) {
    throw new AppError(400, 'La contraseña actual no es correcta.', { errors: { actual: 'La contraseña actual no es correcta.' } });
  }
  usuario.passwordHash = await bcrypt.hash(nueva, COSTE_BCRYPT);
  await usuarios.guardar(usuario);
  logger.auditoria('CONTRASENA', `id_usuario=${id}`);
}
