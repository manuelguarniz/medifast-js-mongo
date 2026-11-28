/** Tipo de cita (RN-02): NUEVO si el paciente no tiene una cita ATENDIDA con el médico; si no, CONTROL. */
export const TIPOS_CITA = Object.freeze({ NUEVO: 'NUEVO', CONTROL: 'CONTROL' });

/** Estados de la cita (RN-05). */
export const ESTADOS_CITA = Object.freeze({
  PENDIENTE_PAGO: 'PENDIENTE_PAGO',
  PROGRAMADA: 'PROGRAMADA',
  ATENDIDA: 'ATENDIDA',
  NO_ASISTIO: 'NO_ASISTIO',
  CANCELADA: 'CANCELADA',
});

/** Cita activa = PENDIENTE_PAGO o PROGRAMADA (RN-01, RN-09). */
export const ESTADOS_ACTIVOS = Object.freeze([ESTADOS_CITA.PENDIENTE_PAGO, ESTADOS_CITA.PROGRAMADA]);

/** Quién canceló (RN-13): el sistema (vencimiento) o el médico. */
export const CANCELADA_POR = Object.freeze({ SISTEMA: 'SISTEMA', MEDICO: 'MEDICO' });
