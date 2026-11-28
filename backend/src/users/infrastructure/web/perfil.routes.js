import { Router } from 'express';
import { auth, requireRol } from '../../../shared/infrastructure/web/auth.middleware.js';
import { validate } from '../../../shared/infrastructure/web/validate.js';
import { reglasContrasena, reglasPerfil } from '../../domain/validation/usuario.validation.js';
import { ROLES } from '../../domain/model/rol.js';
import * as perfilService from '../../application/perfil.service.js';

/** /api/paciente — "Mi perfil" (RF11). */
const router = Router();
router.use(auth, requireRol(ROLES.PACIENTE));

router.get('/perfil', async (req, res) => {
  res.json(await perfilService.perfil(req.usuario.id));
});

router.put('/perfil', validate(reglasPerfil), async (req, res) => {
  res.json(await perfilService.actualizar(req.usuario.id, req.body));
});

router.put('/contrasena', validate(reglasContrasena), async (req, res) => {
  await perfilService.cambiarContrasena(req.usuario.id, req.body.actual, req.body.nueva);
  res.json({ message: 'Tu contraseña fue actualizada.' });
});

export default router;
