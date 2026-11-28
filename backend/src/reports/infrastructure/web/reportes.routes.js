import { Router } from 'express';
import { auth, requireRol } from '../../../shared/infrastructure/web/auth.middleware.js';
import { ROLES } from '../../../users/domain/model/rol.js';
import * as reportes from '../../application/reporte.service.js';

/** /api/medico/reportes — reportes de citas y pagos con exportación a Excel (RF09). */
const router = Router();
router.use(auth, requireRol(ROLES.MEDICO));

const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

router.get('/citas', async (req, res) => res.json(await reportes.reporteCitas(req.usuario.id, req.query)));
router.get('/pagos', async (req, res) => res.json(await reportes.reportePagos(req.usuario.id, req.query)));

router.get('/citas.xlsx', async (req, res) => {
  const { contenido, nombre } = await reportes.exportarCitas(req.usuario.id, req.query);
  res.type(XLSX).attachment(nombre).send(contenido);
});

router.get('/pagos.xlsx', async (req, res) => {
  const { contenido, nombre } = await reportes.exportarPagos(req.usuario.id, req.query);
  res.type(XLSX).attachment(nombre).send(contenido);
});

export default router;
