import { validationResult } from 'express-validator';
import { badRequest } from '../../domain/exception/errores.js';

/** Corre las reglas de express-validator y responde 400 con { errors: { campo: mensaje } } (primer error por campo). */
export function validate(reglas) {
  return [
    ...reglas,
    (req, _res, next) => {
      const resultado = validationResult(req);
      if (resultado.isEmpty()) return next();
      const errors = {};
      for (const error of resultado.array()) {
        const campo = error.path ?? error.param ?? '_';
        if (!(campo in errors)) errors[campo] = error.msg;
      }
      return next(badRequest('Revisa los datos ingresados.', { errors }));
    },
  ];
}
