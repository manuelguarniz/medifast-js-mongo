import { body } from 'express-validator';
import { esFechaValida, fechaLima } from '../utils/fechas.js';

const documentoValido = (valor, { req }) => {
  const doc = String(valor ?? '').replace(/\s+/g, '').toUpperCase();
  if (req.body.tipoDocumento === 'DNI' && !/^\d{8}$/.test(doc)) throw new Error('El DNI debe tener 8 dígitos.');
  if (req.body.tipoDocumento === 'CE' && !/^[0-9A-Z]{9,12}$/.test(doc)) {
    throw new Error('El CE debe tener entre 9 y 12 letras o números.');
  }
  return true;
};

const fechaPasada = (valor) => {
  if (!esFechaValida(valor) || valor >= fechaLima()) throw new Error('Ingresa una fecha de nacimiento anterior a hoy.');
  return true;
};

/** Datos personales comunes a RF02 y RF11 (mismos mensajes que medifast). */
export const datosPersonales = [
  body('nombres').trim().notEmpty().withMessage('Ingresa tus nombres.').bail().isLength({ max: 100 }).withMessage('Tus nombres no pueden superar 100 caracteres.'),
  body('apellidos').trim().notEmpty().withMessage('Ingresa tus apellidos.').bail().isLength({ max: 100 }).withMessage('Tus apellidos no pueden superar 100 caracteres.'),
  body('fechaNacimiento').custom(fechaPasada),
  body('celular').trim().matches(/^9\d{8}$/).withMessage('Ingresa 9 dígitos que empiecen con 9.'),
  body('correo').trim().isEmail().withMessage('Ingresa un correo válido.').bail().isLength({ max: 150 }).withMessage('El correo no puede superar 150 caracteres.'),
];

const contrasenaNueva = (campo) =>
  body(campo)
    .isString().withMessage('Ingresa una contraseña.')
    .bail()
    .isLength({ min: 8 }).withMessage('La contraseña debe tener al menos 8 caracteres.')
    .bail()
    // bcrypt solo usa los primeros 72 bytes.
    .custom((v) => Buffer.byteLength(v, 'utf8') <= 72).withMessage('La contraseña no puede superar los 72 bytes.');

const confirmacion = (campo, original) =>
  body(campo).custom((v, { req }) => {
    if (!v) throw new Error('Confirma tu contraseña.');
    if (v !== req.body[original]) throw new Error('Las contraseñas no coinciden.');
    return true;
  });

export const reglasLogin = [
  body('numeroDocumento').trim().notEmpty().withMessage('Ingresa tu número de documento.'),
  body('contrasena').isString().withMessage('Ingresa tu contraseña.').bail().notEmpty().withMessage('Ingresa tu contraseña.'),
];

export const reglasRegistro = [
  body('tipoDocumento').isIn(['DNI', 'CE']).withMessage('Selecciona el tipo de documento.'),
  body('numeroDocumento').trim().notEmpty().withMessage('Ingresa tu número de documento.').bail().custom(documentoValido),
  ...datosPersonales,
  contrasenaNueva('contrasena'),
  confirmacion('confirmacion', 'contrasena'),
];

export const reglasPerfil = datosPersonales;

export const reglasContrasena = [
  body('actual').isString().withMessage('Ingresa tu contraseña actual.').bail().notEmpty().withMessage('Ingresa tu contraseña actual.'),
  contrasenaNueva('nueva'),
  confirmacion('confirmacion', 'nueva'),
];
