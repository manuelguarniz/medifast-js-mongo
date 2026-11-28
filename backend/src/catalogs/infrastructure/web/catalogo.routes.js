import { Router } from 'express';
import { query } from 'express-validator';
import { auth } from '../../../shared/infrastructure/web/auth.middleware.js';
import { validate } from '../../../shared/infrastructure/web/validate.js';
import * as catalogo from '../../application/catalogo.service.js';

/** /api — consultorio, especialidades y médicos (catálogo para reservar, RF05). */
const router = Router();

router.get('/consultorio', auth, async (_req, res) => res.json(await catalogo.info()));
router.get('/especialidades', auth, async (_req, res) => res.json(await catalogo.especialidades()));
router.get(
  '/medicos',
  auth,
  validate([query('especialidad').optional().isString().trim().isLength({ max: 100 })]),
  async (req, res) => res.json(await catalogo.medicos(req.query.especialidad)),
);

export default router;
