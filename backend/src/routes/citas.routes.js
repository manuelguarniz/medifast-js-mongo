import { Router } from 'express';
import { auth, requireRol } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { uploadComprobante } from '../middleware/upload.js';
import { reglasId, reglasReserva } from '../validators/citas.validators.js';
import { ROLES } from '../models/enums.js';
import * as reservaService from '../services/reserva.service.js';
import * as pagoService from '../services/pago.service.js';
import { constancia } from '../services/constancia.service.js';
import { confirmacionPdf } from '../services/pdf.service.js';
import { info } from '../services/consultorio.service.js';
import { numeroCita } from '../utils/etiquetas.js';

const router = Router();
router.use(auth);
const soloPaciente = requireRol(ROLES.PACIENTE);

/** RF10: próxima cita + historial paginado del paciente. */
router.get('/', soloPaciente, async (req, res) => {
  res.json(await reservaService.historial(req.usuario.id, req.query.pagina));
});

/** RF01: reservar. */
router.post('/', soloPaciente, validate(reglasReserva), async (req, res) => {
  res.status(201).json(await reservaService.reservar(req.usuario.id, req.body.medicoId, req.body.fecha, req.body.horaInicio));
});

router.get('/:id', soloPaciente, validate(reglasId), async (req, res) => {
  res.json(await pagoService.paraPagar(req.params.id, req.usuario.id));
});

/** RF03: adjuntar la constancia (multipart: comprobante, nroOperacion). */
router.post('/:id/pago', soloPaciente, uploadComprobante, validate(reglasId), async (req, res) => {
  res.json(await pagoService.registrarPago(req.params.id, req.usuario.id, req.body?.nroOperacion, req.file));
});

/** RF15: confirmación en PDF. */
router.get('/:id/pdf', soloPaciente, validate(reglasId), async (req, res) => {
  const cita = await reservaService.citaDelPaciente(req.params.id, req.usuario.id);
  const { consultorio } = await info();
  const pdf = await confirmacionPdf(cita, { consultorio: `Consultorio ${consultorio.nombre}` });
  res
    .type('application/pdf')
    .attachment(`confirmacion-${numeroCita(cita.numero)}.pdf`)
    .send(pdf);
});

/** RF12: constancia (paciente dueño o médico de la cita). */
router.get('/:id/constancia', requireRol(ROLES.PACIENTE, ROLES.MEDICO), validate(reglasId), async (req, res) => {
  const archivo = await constancia(req.params.id, req.usuario);
  res.type(archivo.tipo);
  res.set('Content-Disposition', `inline; filename="${archivo.nombre}"`);
  res.sendFile(archivo.ruta);
});

export default router;
