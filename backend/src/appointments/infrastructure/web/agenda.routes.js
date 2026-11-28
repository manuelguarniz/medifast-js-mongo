import { Router } from 'express';
import { auth, requireRol } from '../../../shared/infrastructure/web/auth.middleware.js';
import { validate } from '../../../shared/infrastructure/web/validate.js';
import { reglasId, reglasMotivo } from '../../domain/validation/cita.validation.js';
import { ROLES } from '../../../users/domain/model/rol.js';
import * as gestion from '../../application/gestion-cita.service.js';

/** /api/medico — agenda y acciones sobre la cita (RF04, RF08, RF12–RF14). */
const router = Router();
router.use(auth, requireRol(ROLES.MEDICO));

router.get('/agenda', async (req, res) => {
  res.json(await gestion.agenda(req.usuario.id, req.query));
});

router.get('/citas/:id', validate(reglasId), async (req, res) => {
  res.json(await gestion.detalle(req.params.id, req.usuario.id));
});

router.patch('/citas/:id/validar', validate(reglasId), async (req, res) => {
  res.json(await gestion.validarPago(req.params.id, req.usuario.id));
});

router.patch('/citas/:id/rechazar', validate(reglasMotivo), async (req, res) => {
  res.json(await gestion.rechazarPago(req.params.id, req.usuario.id, req.body.observacion));
});

router.patch('/citas/:id/atendida', validate(reglasId), async (req, res) => {
  res.json(await gestion.marcarAtendida(req.params.id, req.usuario.id));
});

router.patch('/citas/:id/no-asistio', validate(reglasId), async (req, res) => {
  res.json(await gestion.marcarNoAsistio(req.params.id, req.usuario.id));
});

router.patch('/citas/:id/cancelar', validate(reglasMotivo), async (req, res) => {
  res.json(await gestion.cancelar(req.params.id, req.usuario.id, req.body.observacion));
});

export default router;
