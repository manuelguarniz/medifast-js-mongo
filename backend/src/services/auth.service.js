import bcrypt from 'bcryptjs';
import Usuario from '../models/Usuario.js';
import { firmarToken } from '../middleware/auth.js';
import intentosLogin from './intentosLogin.js';
import { AppError, unauthorized } from '../utils/errores.js';
import logger from '../utils/logger.js';

export const normalizarDocumento = (doc) => String(doc ?? '').replace(/\s+/g, '').toUpperCase();

/** Datos del usuario que viajan al frontend (sin hash). */
export function usuarioPublico(usuario) {
  return {
    id: String(usuario._id),
    rol: usuario.rol,
    tipoDocumento: usuario.tipoDocumento,
    numeroDocumento: usuario.numeroDocumento,
    nombres: usuario.nombres,
    apellidos: usuario.apellidos,
    especialidad: usuario.perfilMedico?.especialidad,
  };
}

/** RF07 y RNF03: login por n.º de documento con bcrypt y bloqueo tras 5 intentos fallidos. */
export async function login(numeroDocumento, contrasena) {
  const documento = normalizarDocumento(numeroDocumento);
  if (intentosLogin.estaBloqueado(documento)) {
    logger.auditoria('LOGIN_BLOQUEADO', `documento=${documento}`);
    throw new AppError(429, 'Demasiados intentos fallidos. Tu cuenta está bloqueada por 15 minutos.');
  }
  const usuario = await Usuario.findOne({ numeroDocumento: documento }).select('+passwordHash');
  const correcta = usuario && usuario.activo && (await bcrypt.compare(contrasena ?? '', usuario.passwordHash));
  if (!correcta) {
    intentosLogin.registrarFallo(documento);
    logger.auditoria('LOGIN_FALLIDO', `documento=${documento}`);
    throw unauthorized('Documento o contraseña incorrectos.');
  }
  intentosLogin.reiniciar(documento);
  logger.auditoria('LOGIN', `documento=${documento} rol=${usuario.rol}`);
  return { token: firmarToken(usuario), usuario: usuarioPublico(usuario) };
}

export async function usuarioActual(id) {
  const usuario = await Usuario.findById(id);
  if (!usuario || !usuario.activo) throw unauthorized();
  return usuarioPublico(usuario);
}
