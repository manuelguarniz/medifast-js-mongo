import { EstadoCita, TipoCita } from './cita';

/** Etiquetas en pantalla (README medifast §5.2). */
export const ESTADO_CITA: Record<EstadoCita, string> = {
  PENDIENTE_PAGO: 'Pago pendiente',
  PROGRAMADA: 'Confirmada',
  ATENDIDA: 'Atendida',
  NO_ASISTIO: 'No asistió',
  CANCELADA: 'Cancelada',
};
export const ESTADOS_CITA = Object.keys(ESTADO_CITA) as EstadoCita[];
export const TIPO_CITA: Record<TipoCita, string> = { NUEVO: 'Paciente nuevo', CONTROL: 'Control' };

/** Etiqueta del tipo de cita aceptando valores sin tipo (contextos de plantilla `let c`). */
export const tipoCita = (t: string) => TIPO_CITA[t as TipoCita] ?? t;
export const numeroCita = (n: number) => String(n).padStart(6, '0');
