import { Router } from 'express';
import authRoutes from '../../../auth/infrastructure/web/auth.routes.js';
import perfilRoutes from '../../../users/infrastructure/web/perfil.routes.js';
import catalogoRoutes from '../../../catalogs/infrastructure/web/catalogo.routes.js';
import citasRoutes from '../../../appointments/infrastructure/web/citas.routes.js';
import agendaRoutes from '../../../appointments/infrastructure/web/agenda.routes.js';
import pagoRoutes from '../../../payments/infrastructure/web/pago.routes.js';
import reportesRoutes from '../../../reports/infrastructure/web/reportes.routes.js';

/** Monta los adaptadores web de cada módulo bajo /api (README, sección 8). */
const router = Router();

router.get('/health', (_req, res) => res.json({ status: 'ok' }));
router.use('/auth', authRoutes);
router.use('/', catalogoRoutes);
router.use('/', citasRoutes);
router.use('/citas', pagoRoutes);
router.use('/paciente', perfilRoutes);
router.use('/medico/reportes', reportesRoutes);
router.use('/medico', agendaRoutes);

export default router;
