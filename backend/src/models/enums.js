export const ROLES = Object.freeze({ PACIENTE: 'PACIENTE', MEDICO: 'MEDICO' });
export const TIPOS_DOCUMENTO = Object.freeze(['DNI', 'CE']);
export const TIPOS_CITA = Object.freeze({ NUEVO: 'NUEVO', CONTROL: 'CONTROL' });
export const ESTADOS_CITA = Object.freeze({
  PENDIENTE_PAGO: 'PENDIENTE_PAGO',
  PROGRAMADA: 'PROGRAMADA',
  ATENDIDA: 'ATENDIDA',
  NO_ASISTIO: 'NO_ASISTIO',
  CANCELADA: 'CANCELADA',
});
export const ESTADOS_ACTIVOS = Object.freeze([ESTADOS_CITA.PENDIENTE_PAGO, ESTADOS_CITA.PROGRAMADA]);
export const ESTADOS_PAGO = Object.freeze({ POR_VALIDAR: 'POR_VALIDAR', VALIDADO: 'VALIDADO', RECHAZADO: 'RECHAZADO' });
export const CANCELADA_POR = Object.freeze({ SISTEMA: 'SISTEMA', MEDICO: 'MEDICO' });
export const TIPOS_COMPROBANTE = Object.freeze(['image/jpeg', 'image/png', 'application/pdf']);
