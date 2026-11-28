import { body } from 'express-validator';
import { TIPOS_DOCUMENTO } from '../../../users/domain/model/rol.js';
import { confirmacion, contrasenaNueva, datosPersonales, documentoValido } from '../../../users/domain/validation/usuario.validation.js';

/** RF07: login por n.º de documento. */
export const reglasLogin = [
  body('numeroDocumento').trim().notEmpty().withMessage('Ingresa tu número de documento.'),
  body('contrasena').isString().withMessage('Ingresa tu contraseña.').bail().notEmpty().withMessage('Ingresa tu contraseña.'),
];

/** RF02: registro de paciente (mismos mensajes que medifast). */
export const reglasRegistro = [
  body('tipoDocumento').isIn(TIPOS_DOCUMENTO).withMessage('Selecciona el tipo de documento.'),
  body('numeroDocumento').trim().notEmpty().withMessage('Ingresa tu número de documento.').bail().custom(documentoValido),
  ...datosPersonales,
  contrasenaNueva('contrasena'),
  confirmacion('confirmacion', 'contrasena'),
];
