import bcrypt from 'bcryptjs';
import * as usuarios from '../../users/infrastructure/persistence/usuario.repository.js';
import { normalizarDocumento } from '../../users/domain/model/normalizacion.js';
import { firmarToken } from '../infrastructure/security/jwt.service.js';
import { usuarioSesionDto } from '../domain/dto/usuario-sesion.dto.js';
import intentosLogin from './intentos-login.service.js';
import { AppError, unauthorized } from '../../shared/domain/exception/errores.js';
import logger from '../../shared/infrastructure/logging/logger.js';

/** RF07 y RNF03: login por n.º de documento con bcrypt y bloqueo tras 5 intentos fallidos. */
export async function login(numeroDocumento, contrasena) {
  const documento = normalizarDocumento(numeroDocumento);
  if (intentosLogin.estaBloqueado(documento)) {
    logger.auditoria('LOGIN_BLOQUEADO', `documento=${documento}`);
    throw new AppError(429, 'Demasiados intentos fallidos. Tu cuenta está bloqueada por 15 minutos.');
  }
  const usuario = await usuarios.buscarPorDocumentoConHash(documento);
  const correcta = usuario && usuario.activo && (await bcrypt.compare(contrasena ?? '', usuario.passwordHash));
  if (!correcta) {
    intentosLogin.registrarFallo(documento);
    logger.auditoria('LOGIN_FALLIDO', `documento=${documento}`);
    throw unauthorized('Documento o contraseña incorrectos.');
  }
  intentosLogin.reiniciar(documento);
  logger.auditoria('LOGIN', `documento=${documento} rol=${usuario.rol}`);
  return { token: firmarToken(usuario), usuario: usuarioSesionDto(usuario) };
}

export async function usuarioActual(id) {
  const usuario = await usuarios.buscarPorId(id);
  if (!usuario || !usuario.activo) throw unauthorized();
  return usuarioSesionDto(usuario);
}
