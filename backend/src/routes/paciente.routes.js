import { Router } from 'express';
import { query } from 'express-validator';
import { auth, requireRol } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { reglasContrasena, reglasPerfil } from '../validators/auth.validators.js';
import { ROLES } from '../models/enums.js';
import * as pacienteService from '../services/paciente.service.js';
import * as reservaService from '../services/reserva.service.js';

const router = Router();
router.use(auth, requireRol(ROLES.PACIENTE));

router.get(
  '/disponibilidad',
  validate([query('medicoId').isMongoId().withMessage('Selecciona un médico.'), query('fecha').optional().isString()]),
  async (req, res) => {
    res.json(await reservaService.disponibilidad(req.usuario.id, req.query.medicoId, req.query.fecha));
  },
);

router.get('/perfil', async (req, res) => {
  res.json(await pacienteService.perfil(req.usuario.id));
});

router.put('/perfil', validate(reglasPerfil), async (req, res) => {
  res.json(await pacienteService.actualizar(req.usuario.id, req.body));
});

router.put('/contrasena', validate(reglasContrasena), async (req, res) => {
  await pacienteService.cambiarContrasena(req.usuario.id, req.body.actual, req.body.nueva);
  res.json({ message: 'Tu contraseña fue actualizada.' });
});

export default router;
