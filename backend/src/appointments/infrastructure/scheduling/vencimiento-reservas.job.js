import { vencerReservas } from '../../application/vencimiento.service.js';
import logger from '../../../shared/infrastructure/logging/logger.js';

/** Ejecuta el vencimiento de reservas cada `intervaloMs` (cada minuto, como el evento MySQL de medifast). */
export function iniciarJobVencimiento(intervaloMs = 60_000) {
  const ejecutar = () => vencerReservas().catch((e) => logger.error(`Job de vencimiento: ${e.message}`));
  ejecutar();
  const timer = setInterval(ejecutar, intervaloMs);
  timer.unref();
  return () => clearInterval(timer);
}
