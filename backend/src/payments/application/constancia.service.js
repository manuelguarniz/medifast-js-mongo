import path from 'node:path';
import * as citas from '../../appointments/infrastructure/persistence/cita.repository.js';
import * as almacenamiento from '../infrastructure/storage/almacenamiento-local.js';
import { ROLES } from '../../users/domain/model/rol.js';
import { numeroCita } from '../../appointments/domain/model/etiquetas.js';
import { forbidden, notFound } from '../../shared/domain/exception/errores.js';

/** RF12: la constancia solo la ven el paciente dueño y el médico de la cita. */
export async function constancia(citaId, usuario) {
  const cita = await citas.buscarPorId(citaId);
  if (!cita) throw notFound('No se encontró la cita.');
  const propietario = usuario.rol === ROLES.PACIENTE ? cita.pacienteId : cita.medicoId;
  if (String(propietario) !== String(usuario.id)) throw forbidden('No tienes acceso a esta constancia.');
  if (!cita.pago?.comprobanteRuta) throw notFound('La cita no tiene una constancia adjunta.');

  const archivo = almacenamiento.resolver(cita.pago.comprobanteRuta);
  if (!archivo) throw notFound('No se encontró el archivo de la constancia.');
  return { ruta: archivo, tipo: cita.pago.comprobanteTipo, nombre: `constancia-${numeroCita(cita.numero)}${path.extname(archivo)}` };
}
