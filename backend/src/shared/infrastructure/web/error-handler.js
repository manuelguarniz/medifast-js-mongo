import multer from 'multer';
import mongoose from 'mongoose';
import { AppError } from '../../domain/exception/errores.js';
import logger from '../logging/logger.js';

export function notFoundHandler(req, _res, next) {
  next(new AppError(404, `No existe la ruta ${req.method} ${req.originalUrl}`));
}

/** Manejo de errores centralizado: AppError, validación de Mongoose, multer, JSON inválido y errores inesperados. */
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.status).json({ message: err.message, errors: err.errors, code: err.code, data: err.data });
  }
  if (err instanceof multer.MulterError) {
    const message = err.code === 'LIMIT_FILE_SIZE' ? 'El archivo supera los 5 MB.' : 'No se pudo leer el archivo.';
    return res.status(400).json({ message, errors: { comprobante: message } });
  }
  if (err instanceof mongoose.Error.ValidationError) {
    const errors = Object.fromEntries(Object.entries(err.errors).map(([k, v]) => [k, v.message]));
    return res.status(400).json({ message: 'Revisa los datos ingresados.', errors });
  }
  if (err instanceof mongoose.Error.CastError) {
    return res.status(404).json({ message: 'No se encontró el recurso solicitado.' });
  }
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'El cuerpo de la petición no es JSON válido.' });
  }
  logger.error(`${req.method} ${req.originalUrl} → ${err?.message}`, err?.stack);
  return res.status(500).json({ message: 'Ocurrió un error inesperado. Inténtalo de nuevo.' });
}
