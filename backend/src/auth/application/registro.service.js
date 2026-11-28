import bcrypt from 'bcryptjs';
import * as usuarios from '../../users/infrastructure/persistence/usuario.repository.js';
import { ROLES } from '../../users/domain/model/rol.js';
import { normalizarCorreo, normalizarDocumento, normalizarEspacios } from '../../users/domain/model/normalizacion.js';
import { correoDuplicado, documentoDuplicado, traducirDuplicado } from '../../users/domain/model/errores-usuario.js';
import { usuarioSesionDto } from '../domain/dto/usuario-sesion.dto.js';
import logger from '../../shared/infrastructure/logging/logger.js';

const COSTE_BCRYPT = 10;

/** RF02: registra un paciente con documento y correo únicos (RN-12). */
export async function registrar(dto) {
  const numeroDocumento = normalizarDocumento(dto.numeroDocumento);
  const correo = normalizarCorreo(dto.correo);
  if (await usuarios.existeDocumento(numeroDocumento)) throw documentoDuplicado();
  if (await usuarios.existeCorreoPaciente(correo)) throw correoDuplicado();
  try {
    const usuario = await usuarios.crear({
      tipoDocumento: dto.tipoDocumento,
      numeroDocumento,
      passwordHash: await bcrypt.hash(dto.contrasena, COSTE_BCRYPT),
      rol: ROLES.PACIENTE,
      nombres: normalizarEspacios(dto.nombres),
      apellidos: normalizarEspacios(dto.apellidos),
      perfilPaciente: { fechaNacimiento: new Date(`${dto.fechaNacimiento}T00:00:00Z`), celular: dto.celular.trim(), correo },
    });
    logger.auditoria('REGISTRO', `documento=${numeroDocumento}`);
    return usuarioSesionDto(usuario);
  } catch (error) {
    throw traducirDuplicado(error);
  }
}
