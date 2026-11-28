import jwt from 'jsonwebtoken';
import env from '../../../shared/infrastructure/config/env.js';

/** Emisión y verificación de JWT (RF07). El token dura JWT_EXPIRES_IN (30 min, como la sesión de medifast). */
export function firmarToken(usuario) {
  return jwt.sign({ rol: usuario.rol, doc: usuario.numeroDocumento }, env.jwtSecret, {
    subject: String(usuario._id),
    expiresIn: env.jwtExpiresIn,
  });
}

/** Devuelve { id, rol, documento } o lanza si el token es inválido o venció. */
export function verificarToken(token) {
  const payload = jwt.verify(token, env.jwtSecret);
  return { id: payload.sub, rol: payload.rol, documento: payload.doc };
}
