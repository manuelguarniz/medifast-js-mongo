import { Router } from 'express';
import { auth } from '../middleware/auth.js';
import { info } from '../services/consultorio.service.js';
import authRoutes from './auth.routes.js';
import pacienteRoutes from './paciente.routes.js';
import citasRoutes from './citas.routes.js';
import medicoRoutes from './medico.routes.js';

const router = Router();

router.get('/health', (_req, res) => res.json({ status: 'ok' }));
router.use('/auth', authRoutes);
router.get('/consultorio', auth, async (_req, res) => res.json(await info()));
router.use('/paciente', pacienteRoutes);
router.use('/citas', citasRoutes);
router.use('/medico', medicoRoutes);

export default router;
