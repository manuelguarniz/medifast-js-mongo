import { Router } from 'express';
import { auth } from '../middleware/auth.js';
import { query } from 'express-validator';
import { validate } from '../middleware/validate.js';
import { especialidades, info, medicos } from '../services/consultorio.service.js';
import authRoutes from './auth.routes.js';
import pacienteRoutes from './paciente.routes.js';
import citasRoutes from './citas.routes.js';
import medicoRoutes from './medico.routes.js';

const router = Router();

router.get('/health', (_req, res) => res.json({ status: 'ok' }));
router.use('/auth', authRoutes);
router.get('/consultorio', auth, async (_req, res) => res.json(await info()));
/** Catálogo para reservar: especialidades con médicos activos y médicos por especialidad. */
router.get('/especialidades', auth, async (_req, res) => res.json(await especialidades()));
router.get(
  '/medicos',
  auth,
  validate([query('especialidad').optional().isString().trim().isLength({ max: 100 })]),
  async (req, res) => res.json(await medicos(req.query.especialidad)),
);
router.use('/paciente', pacienteRoutes);
router.use('/citas', citasRoutes);
router.use('/medico', medicoRoutes);

export default router;
