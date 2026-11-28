import fs from 'node:fs';
import path from 'node:path';
import Cita from '../models/Cita.js';
import { ROLES } from '../models/enums.js';
import { forbidden, notFound } from '../utils/errores.js';
import { numeroCita } from '../utils/etiquetas.js';
import env from '../config/env.js';

/** RF12: la constancia solo la ven el paciente dueño y el médico de la cita; nunca fuera de UPLOADS_DIR (RNF06). */
export async function constancia(citaId, usuario) {
  const cita = await Cita.findById(citaId);
  if (!cita) throw notFound('No se encontró la cita.');
  const propietario = usuario.rol === ROLES.PACIENTE ? cita.pacienteId : cita.medicoId;
  if (String(propietario) !== String(usuario.id)) throw forbidden('No tienes acceso a esta constancia.');
  if (!cita.pago?.comprobanteRuta) throw notFound('La cita no tiene una constancia adjunta.');

  const carpeta = path.resolve(env.uploadsDir);
  const archivo = path.resolve(cita.pago.comprobanteRuta);
  if (!archivo.startsWith(carpeta + path.sep) || !fs.existsSync(archivo)) {
    throw notFound('No se encontró el archivo de la constancia.');
  }
  return {
    ruta: archivo,
    tipo: cita.pago.comprobanteTipo,
    nombre: `constancia-${numeroCita(cita.numero)}${path.extname(archivo)}`,
  };
}
