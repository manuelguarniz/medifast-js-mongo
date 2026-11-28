/** Etiquetas en pantalla de los estados (README medifast §5.2); se usan en el PDF y en Excel. */
export const ESTADO_CITA = {
  PENDIENTE_PAGO: 'Pago pendiente',
  PROGRAMADA: 'Confirmada',
  ATENDIDA: 'Atendida',
  NO_ASISTIO: 'No asistió',
  CANCELADA: 'Cancelada',
};

export const ESTADO_PAGO = {
  POR_VALIDAR: 'Por validar',
  VALIDADO: 'Verificado',
  RECHAZADO: 'Rechazado',
};

export const TIPO_CITA = { NUEVO: 'Paciente nuevo', CONTROL: 'Control' };

export const numeroCita = (numero) => String(numero).padStart(6, '0');
export const soles = (monto) => (monto == null ? '—' : `S/ ${Number(monto).toFixed(2)}`);
