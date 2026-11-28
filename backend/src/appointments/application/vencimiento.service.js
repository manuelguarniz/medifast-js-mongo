import * as citas from '../infrastructure/persistence/cita.repository.js';
import logger from '../../shared/infrastructure/logging/logger.js';

export const OBSERVACION_VENCIDA = 'Tiempo de reserva vencido';

/** RF16 / RN-04: cancela las reservas PENDIENTE_PAGO cuyo apartado de 15 min venció y libera sus bloques. */
export async function vencerReservas(ahora = new Date()) {
  const { modifiedCount } = await citas.cancelarVencidas(ahora, OBSERVACION_VENCIDA);
  if (modifiedCount) logger.auditoria('VENCIMIENTO', `citas=${modifiedCount}`);
  return modifiedCount;
}
