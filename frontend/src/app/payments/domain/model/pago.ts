export type EstadoPago = 'POR_VALIDAR' | 'VALIDADO' | 'RECHAZADO';

/** Pago simulado con Yape, embebido en la cita. */
export interface Pago {
  monto: number;
  nroOperacion: string | null;
  comprobanteTipo: string;
  estado: EstadoPago;
  fechaPago: string;
  validadoEn: string | null;
}

/** Etiquetas en pantalla (README medifast §5.2). */
export const ESTADO_PAGO: Record<EstadoPago, string> = { POR_VALIDAR: 'Por validar', VALIDADO: 'Verificado', RECHAZADO: 'Rechazado' };
