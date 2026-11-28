import { Router } from 'express';
import { auth, requireRol } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { reglasId, reglasMotivo } from '../validators/citas.validators.js';
import { ROLES } from '../models/enums.js';
import * as gestion from '../services/gestionCita.service.js';
import * as reportes from '../services/reporte.service.js';
import { excelCitas, excelPagos } from '../services/excel.service.js';

const router = Router();
router.use(auth, requireRol(ROLES.MEDICO));

const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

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

router.get('/reportes/citas', async (req, res) => {
  res.json(await reportes.reporteCitas(req.usuario.id, req.query));
});

router.get('/reportes/citas.xlsx', async (req, res) => {
  const reporte = await reportes.reporteCitas(req.usuario.id, req.query, { completo: true });
  const { desde, hasta } = reporte.filtros;
  res.type(XLSX).attachment(`reporte-citas_${desde}_${hasta}.xlsx`).send(Buffer.from(await excelCitas(reporte)));
});

router.get('/reportes/pagos', async (req, res) => {
  res.json(await reportes.reportePagos(req.usuario.id, req.query));
});

router.get('/reportes/pagos.xlsx', async (req, res) => {
  const reporte = await reportes.reportePagos(req.usuario.id, req.query, { completo: true });
  const { desde, hasta } = reporte.filtros;
  res.type(XLSX).attachment(`reporte-pagos_${desde}_${hasta}.xlsx`).send(Buffer.from(await excelPagos(reporte)));
});

export default router;
