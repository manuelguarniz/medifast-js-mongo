import { Router } from 'express';
import { auth } from '../../../shared/infrastructure/web/auth.middleware.js';
import { validate } from '../../../shared/infrastructure/web/validate.js';
import { reglasLogin, reglasRegistro } from '../../domain/validation/auth.validation.js';
import * as authService from '../../application/auth.service.js';
import * as registroService from '../../application/registro.service.js';
import logger from '../../../shared/infrastructure/logging/logger.js';

/** /api/auth — login, registro, usuario actual y logout (RF02, RF07). */
const router = Router();

router.post('/login', validate(reglasLogin), async (req, res) => {
  res.json(await authService.login(req.body.numeroDocumento, req.body.contrasena));
});

router.post('/register', validate(reglasRegistro), async (req, res) => {
  const usuario = await registroService.registrar(req.body);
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
