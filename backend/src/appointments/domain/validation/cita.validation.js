import { body, param } from 'express-validator';
import { FECHA_RE, HORA_RE } from '../../../shared/domain/model/fechas.js';

export const reglasId = [param('id').isMongoId().withMessage('Identificador inválido.')];

export const reglasReserva = [
  body('medicoId').isMongoId().withMessage('Selecciona un médico.'),
  body('fecha').matches(FECHA_RE).withMessage('Selecciona una fecha.'),
  body('horaInicio').matches(HORA_RE).withMessage('Selecciona un horario.'),
];

export const reglasMotivo = [
  ...reglasId,
  body('observacion').trim().notEmpty().withMessage('Ingresa el motivo.').bail().isLength({ max: 500 }).withMessage('El motivo no puede superar los 500 caracteres.'),
];
