import { Router } from 'express';
import { auth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { reglasLogin, reglasRegistro } from '../validators/auth.validators.js';
import * as authService from '../services/auth.service.js';
import * as pacienteService from '../services/paciente.service.js';
import logger from '../utils/logger.js';

const router = Router();

router.post('/login', validate(reglasLogin), async (req, res) => {
  res.json(await authService.login(req.body.numeroDocumento, req.body.contrasena));
});

router.post('/register', validate(reglasRegistro), async (req, res) => {
  const usuario = await pacienteService.registrar(req.body);
  res.status(201).json({ usuario, message: 'Tu cuenta fue creada. Ya puedes iniciar sesión.' });
});

router.get('/me', auth, async (req, res) => {
  res.json(await authService.usuarioActual(req.usuario.id));
});

/** Con JWT el cierre de sesión es del cliente (borra el token); se registra para la auditoría (RNF13). */
router.post('/logout', auth, (req, res) => {
  logger.auditoria('LOGOUT', `documento=${req.usuario.documento}`);
  res.status(204).end();
});

export default router;
