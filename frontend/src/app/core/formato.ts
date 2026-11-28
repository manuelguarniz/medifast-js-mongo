import { HttpErrorResponse } from '@angular/common/http';
import { ApiError, EstadoCita, EstadoPago, TipoCita } from './models';

/** Etiquetas en pantalla (README medifast §5.2). */
export const ESTADO_CITA: Record<EstadoCita, string> = {
  PENDIENTE_PAGO: 'Pago pendiente',
  PROGRAMADA: 'Confirmada',
  ATENDIDA: 'Atendida',
  NO_ASISTIO: 'No asistió',
  CANCELADA: 'Cancelada',
};
export const ESTADO_PAGO: Record<EstadoPago, string> = { POR_VALIDAR: 'Por validar', VALIDADO: 'Verificado', RECHAZADO: 'Rechazado' };
export const TIPO_CITA: Record<TipoCita, string> = { NUEVO: 'Paciente nuevo', CONTROL: 'Control' };
export const ESTADOS_CITA = Object.keys(ESTADO_CITA) as EstadoCita[];

const enUtc = (fecha: string) => new Date(`${fecha}T12:00:00Z`);
const capitalizar = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** "Miércoles 11 de noviembre" */
export const fechaLarga = (fecha: string, conAnio = false) =>
  capitalizar(
    new Intl.DateTimeFormat('es-PE', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', ...(conAnio ? { year: 'numeric' } : {}) })
      .format(enUtc(fecha))
      .replace(',', ''),
  );

/** "Mié 11 nov" */
export const fechaCorta = (fecha: string) =>
  capitalizar(new Intl.DateTimeFormat('es-PE', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' }).format(enUtc(fecha)).replace(/[.,]/g, ''));

export const fechaNumerica = (fecha: string) => fecha.split('-').reverse().join('/');

export const fechaHora = (iso: string | null | undefined) =>
  iso ? new Intl.DateTimeFormat('es-PE', { timeZone: 'America/Lima', dateStyle: 'short', timeStyle: 'short' }).format(new Date(iso)) : '—';

export const soles = (monto: number | null | undefined) => (monto == null ? '—' : `S/ ${monto.toFixed(2)}`);
export const numeroCita = (n: number) => String(n).padStart(6, '0');
export const iniciales = (nombres: string, apellidos: string) => `${nombres.charAt(0)}${apellidos.charAt(0)}`.toUpperCase();

/** Fecha AAAA-MM-DD ↔ Date local (para mat-datepicker). */
export const aIso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const deIso = (f: string) => {
  const [a, m, d] = f.split('-').map(Number);
  return new Date(a, m - 1, d);
};
export const sumarDias = (fecha: string, dias: number) => {
  const d = enUtc(fecha);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
};
export const diaSemana = (fecha: string) => enUtc(fecha).getUTCDay() || 7;

/** Mensaje y errores por campo de una respuesta de error del API. */
export function leerError(error: unknown): ApiError {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) return { message: 'No se pudo conectar con el servidor.' };
    const body = error.error as ApiError | null;
    if (body && typeof body === 'object' && 'message' in body) return body;
  }
  return { message: 'Ocurrió un error inesperado. Inténtalo de nuevo.' };
}

const DIAS_CORTOS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

/** Horario semanal agrupado por tramo: ["Lun, Mié, Vie · 15:00–19:00", …]. */
export function resumenHorario(horario: { diaSemana: number; horaInicio: string; horaFin: string }[]) {
  const tramos = new Map<string, number[]>();
  for (const t of horario) {
    const clave = `${t.horaInicio}–${t.horaFin}`;
    tramos.set(clave, [...(tramos.get(clave) ?? []), t.diaSemana]);
  }
  return [...tramos].map(([horas, dias]) => {
    const orden = [...new Set(dias)].sort();
    const consecutivos = orden.length > 2 && orden.every((d, i) => i === 0 || d === orden[i - 1] + 1);
    const texto = consecutivos ? `${DIAS_CORTOS[orden[0] - 1]} a ${DIAS_CORTOS[orden.at(-1)! - 1]}` : orden.map((d) => DIAS_CORTOS[d - 1]).join(', ');
    return `${texto} · ${horas}`;
  });
}

/** Ícono de Material Symbols para una especialidad. */
export function iconoEspecialidad(nombre: string) {
  const n = nombre.toLowerCase();
  if (n.includes('cardio')) return 'cardiology';
  if (n.includes('pediat')) return 'child_care';
  if (n.includes('derma')) return 'dermatology';
  if (n.includes('gineco') || n.includes('obstet')) return 'pregnant_woman';
  if (n.includes('trauma')) return 'orthopedics';
  if (n.includes('interna')) return 'stethoscope';
  return 'medical_services';
}

/** Etiqueta del tipo de cita aceptando valores sin tipo (contextos de plantilla `let c`). */
export const tipoCita = (t: string) => TIPO_CITA[t as TipoCita] ?? t;
