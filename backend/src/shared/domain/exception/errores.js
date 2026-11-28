/** Error de negocio con código HTTP; lo traduce el middleware errorHandler. */
export class AppError extends Error {
  constructor(status, message, { errors, code, data } = {}) {
    super(message);
    this.status = status;
    this.errors = errors;
    this.code = code;
    this.data = data;
  }
}

export const badRequest = (message, opts) => new AppError(400, message, opts);
export const unauthorized = (message = 'Inicia sesión para continuar.') => new AppError(401, message);
export const forbidden = (message = 'No tienes permiso para acceder a este recurso.') => new AppError(403, message);
export const notFound = (message = 'No se encontró el recurso solicitado.') => new AppError(404, message);
export const conflict = (message, opts) => new AppError(409, message, opts);

export const SIN_ACCIONES = 'La cita ya no admite esta acción. Actualiza la página.';
