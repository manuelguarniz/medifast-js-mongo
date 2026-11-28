import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import { forbidden, unauthorized } from '../utils/errores.js';

/** Exige un JWT válido en Authorization: Bearer y deja { id, rol, documento } en req.usuario. */
export function auth(req, _res, next) {
  const cabecera = req.get('authorization') ?? '';
  const [esquema, token] = cabecera.split(' ');
  if (esquema !== 'Bearer' || !token) return next(unauthorized());
  try {
    const payload = jwt.verify(token, env.jwtSecret);
    req.usuario = { id: payload.sub, rol: payload.rol, documento: payload.doc };
    return next();
  } catch {
    return next(unauthorized('Tu sesión venció. Inicia sesión de nuevo.'));
  }
}

/** Control de acceso por rol (RBAC, RF07). */
export function requireRol(...roles) {
  return (req, _res, next) => {
    if (!req.usuario) return next(unauthorized());
    if (!roles.includes(req.usuario.rol)) return next(forbidden());
    return next();
  };
}

export function firmarToken(usuario) {
  return jwt.sign({ rol: usuario.rol, doc: usuario.numeroDocumento }, env.jwtSecret, {
    subject: String(usuario._id),
    expiresIn: env.jwtExpiresIn,
  });
}
