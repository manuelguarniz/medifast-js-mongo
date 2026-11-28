import Cita from '../models/Cita.js';
import { CANCELADA_POR, ESTADOS_CITA } from '../models/enums.js';
import logger from '../utils/logger.js';

export const OBSERVACION_VENCIDA = 'Tiempo de reserva vencido';

/**
 * RF16 / RN-04: cancela las reservas PENDIENTE_PAGO vencidas. `activa: false` las saca de los índices únicos
 * parciales, así que el horario y el paciente quedan libres en la misma escritura.
 */
export async function vencerReservas(ahora = new Date()) {
  const { modifiedCount } = await Cita.updateMany(
    { estado: ESTADOS_CITA.PENDIENTE_PAGO, expiraEn: { $lte: ahora } },
    {
      $set: {
        estado: ESTADOS_CITA.CANCELADA,
        activa: false,
        canceladaPor: CANCELADA_POR.SISTEMA,
        observacion: OBSERVACION_VENCIDA,
      },
    },
  );
  if (modifiedCount) logger.auditoria('VENCIMIENTO', `citas=${modifiedCount}`);
  return modifiedCount;
}

/** Ejecuta el vencimiento cada `intervaloMs` (por defecto, cada minuto como el evento MySQL). */
export function iniciarJobVencimiento(intervaloMs = 60_000) {
  const ejecutar = () => vencerReservas().catch((e) => logger.error(`Job de vencimiento: ${e.message}`));
  ejecutar();
  const timer = setInterval(ejecutar, intervaloMs);
  timer.unref();
  return () => clearInterval(timer);
}
