import { Router } from 'express';
import { query } from 'express-validator';
import { auth, requireRol } from '../../../shared/infrastructure/web/auth.middleware.js';
import { validate } from '../../../shared/infrastructure/web/validate.js';
import { reglasId, reglasReserva } from '../../domain/validation/cita.validation.js';
import { ROLES } from '../../../users/domain/model/rol.js';
import * as reservaService from '../../application/reserva.service.js';
import * as historialService from '../../application/historial.service.js';
import { generarConfirmacion } from '../../application/confirmacion.service.js';
import { info } from '../../../catalogs/application/catalogo.service.js';

/** Reserva e historial del paciente (RF01, RF05, RF10, RF15). Se monta en /api. */
const router = Router();
const paciente = [auth, requireRol(ROLES.PACIENTE)];

router.get(
  '/paciente/disponibilidad',
  paciente,
  validate([query('medicoId').isMongoId().withMessage('Selecciona un médico.'), query('fecha').optional().isString()]),
  async (req, res) => res.json(await reservaService.disponibilidad(req.usuario.id, req.query.medicoId, req.query.fecha)),
);

router.get('/citas', paciente, async (req, res) => {
  res.json(await historialService.historial(req.usuario.id, req.query.pagina));
});

router.post('/citas', paciente, validate(reglasReserva), async (req, res) => {
  const { medicoId, fecha, horaInicio } = req.body;
  res.status(201).json(await reservaService.reservar(req.usuario.id, medicoId, fecha, horaInicio));
});

/** Cita del paciente con el número de Yape de ejemplo (P3, P4). */
router.get('/citas/:id', paciente, validate(reglasId), async (req, res) => {
  const [cita, { yapeNumero }] = await Promise.all([historialService.detalleParaPaciente(req.params.id, req.usuario.id), info()]);
  res.json({ cita, yapeNumero });
});

router.get('/citas/:id/pdf', paciente, validate(reglasId), async (req, res) => {
  const { contenido, nombre } = await generarConfirmacion(req.params.id, req.usuario.id);
  res.type('application/pdf').attachment(nombre).send(contenido);
});

export default router;
