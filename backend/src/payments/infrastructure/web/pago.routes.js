import { Router } from 'express';
import { auth, requireRol } from '../../../shared/infrastructure/web/auth.middleware.js';
import { validate } from '../../../shared/infrastructure/web/validate.js';
import { reglasId } from '../../../appointments/domain/validation/cita.validation.js';
import { ROLES } from '../../../users/domain/model/rol.js';
import { uploadComprobante } from './upload.js';
import { registrarPago } from '../../application/pago.service.js';
import { constancia } from '../../application/constancia.service.js';

/** /api/citas/:id — pago simulado con Yape y constancia (RF03, RF12). */
const router = Router();
router.use(auth);

router.post('/:id/pago', requireRol(ROLES.PACIENTE), uploadComprobante, validate(reglasId), async (req, res) => {
  res.json(await registrarPago(req.params.id, req.usuario.id, req.body?.nroOperacion, req.file));
});

router.get('/:id/constancia', requireRol(ROLES.PACIENTE, ROLES.MEDICO), validate(reglasId), async (req, res) => {
  const archivo = await constancia(req.params.id, req.usuario);
  res.type(archivo.tipo);
  res.set('Content-Disposition', `inline; filename="${archivo.nombre}"`);
  res.sendFile(archivo.ruta);
});

export default router;
