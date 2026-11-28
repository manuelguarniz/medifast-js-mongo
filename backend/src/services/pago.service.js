import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import Cita from '../models/Cita.js';
import { CANCELADA_POR, ESTADOS_CITA, ESTADOS_PAGO } from '../models/enums.js';
import { citaDelPaciente } from './reserva.service.js';
import { contextoDeMedico, tarifa } from './consultorio.service.js';
import { citaDto } from './citaVista.js';
import { AppError, badRequest, conflict } from '../utils/errores.js';
import env from '../config/env.js';
import logger from '../utils/logger.js';

export const TAMANO_MAXIMO = 5 * 1024 * 1024;
const FIRMAS = [
  { tipo: 'image/jpeg', ext: '.jpg', bytes: [0xff, 0xd8, 0xff] },
  { tipo: 'image/png', ext: '.png', bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
  { tipo: 'application/pdf', ext: '.pdf', bytes: [0x25, 0x50, 0x44, 0x46, 0x2d] },
];

/** RNF06: el tipo se decide por los primeros bytes, no por lo que declara el navegador. */
export function tipoReal(buffer) {
  return FIRMAS.find((f) => buffer?.length >= f.bytes.length && f.bytes.every((b, i) => buffer[i] === b)) ?? null;
}

/** RN-11: constancia obligatoria, hasta 5 MB, JPG/PNG/PDF; n.º de operación opcional, solo dígitos, hasta 30. */
export function validarPago(archivo, nroOperacion) {
  const errors = {};
  let firma = null;
  if (!archivo?.buffer?.length) errors.comprobante = 'Adjunta la constancia de pago.';
  else if (archivo.size > TAMANO_MAXIMO) errors.comprobante = 'El archivo supera los 5 MB.';
  else {
    firma = tipoReal(archivo.buffer);
    if (!firma) errors.comprobante = 'Formato no permitido. Usa JPG, PNG o PDF.';
  }
  const operacion = String(nroOperacion ?? '').trim() || null;
  if (operacion && !/^\d+$/.test(operacion)) errors.nroOperacion = 'Ingresa solo números.';
  else if (operacion && operacion.length > 30) errors.nroOperacion = 'El n.º de operación no puede superar los 30 dígitos.';
  return { errors, firma, operacion };
}

const reservaVencida = () => new AppError(410, 'Tu reserva venció. Elige un nuevo horario.', { code: 'RESERVA_VENCIDA' });

/** RF03 y RN-04: solo se paga una reserva PENDIENTE_PAGO cuyo plazo no venció. */
function verificarPendiente(cita, ahora) {
  const canceladaPorSistema = cita.estado === ESTADOS_CITA.CANCELADA && cita.canceladaPor === CANCELADA_POR.SISTEMA;
  const pendienteVencida = cita.estado === ESTADOS_CITA.PENDIENTE_PAGO && (!cita.expiraEn || cita.expiraEn <= ahora);
  if (canceladaPorSistema || pendienteVencida) throw reservaVencida();
  if (cita.estado !== ESTADOS_CITA.PENDIENTE_PAGO) throw conflict('Esta cita ya no espera un pago.');
}

/** Datos de P3: cita, monto, segundos restantes y número de Yape de ejemplo. */
export async function paraPagar(citaId, pacienteId) {
  const cita = await citaDelPaciente(citaId, pacienteId);
  const { medico } = await contextoDeMedico(cita.medicoId);
  return { cita: citaDto(cita, { precioTarifa: tarifa(medico, cita.tipoCita).precio }), yapeNumero: env.yapeNumero };
}

/** RF03: guarda la constancia, crea el pago POR_VALIDAR y deja la cita PROGRAMADA en una sola escritura. */
export async function registrarPago(citaId, pacienteId, nroOperacion, archivo, ahora = new Date()) {
  const cita = await citaDelPaciente(citaId, pacienteId);
  verificarPendiente(cita, ahora);
  const { errors, firma, operacion } = validarPago(archivo, nroOperacion);
  if (Object.keys(errors).length) throw badRequest('Revisa los datos del pago.', { errors });

  // El monto es la tarifa del médico de la cita (RN-03). Se lee antes de guardar el archivo.
  const { medico } = await contextoDeMedico(cita.medicoId);
  const monto = tarifa(medico, cita.tipoCita).precio;

  const carpeta = path.resolve(env.uploadsDir);
  await fs.mkdir(carpeta, { recursive: true });
  const ruta = path.join(carpeta, `${randomUUID()}${firma.ext}`);
  await fs.writeFile(ruta, archivo.buffer, { flag: 'wx' });

  const actualizada = await Cita.findOneAndUpdate(
    { _id: cita._id, estado: ESTADOS_CITA.PENDIENTE_PAGO, expiraEn: { $gt: ahora }, pago: { $exists: false } },
    {
      $set: {
        estado: ESTADOS_CITA.PROGRAMADA,
        activa: true,
        pago: {
          metodo: 'YAPE_SIMULADO',
          monto,
          nroOperacion: operacion,
          comprobanteRuta: path.relative(process.cwd(), ruta).split(path.sep).join('/'),
          comprobanteTipo: firma.tipo,
          estado: ESTADOS_PAGO.POR_VALIDAR,
          fechaPago: ahora,
        },
      },
    },
    { new: true, runValidators: true },
  );
  if (!actualizada) {
    // El job de vencimiento u otra petición ganó la carrera: no dejar el archivo huérfano.
    await fs.rm(ruta, { force: true });
    verificarPendiente(await Cita.findById(cita._id), ahora);
    throw conflict('Esta cita ya no espera un pago.');
  }
  logger.auditoria('CONSTANCIA', `cita=${actualizada.numero}`);
  return citaDto(actualizada);
}
