import { verificarToken } from '../../../auth/infrastructure/security/jwt.service.js';
import { forbidden, unauthorized } from '../../domain/exception/errores.js';

/** Exige un JWT válido en Authorization: Bearer y deja el usuario actual en req.usuario ({ id, rol, documento }). */
export function auth(req, _res, next) {
  const [esquema, token] = (req.get('authorization') ?? '').split(' ');
  if (esquema !== 'Bearer' || !token) return next(unauthorized());
  try {
    req.usuario = verificarToken(token);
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
