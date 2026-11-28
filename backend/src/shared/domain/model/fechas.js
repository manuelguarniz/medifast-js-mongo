/**
 * Fechas en la zona del consultorio (America/Lima, UTC-5 sin horario de verano). Las fechas de calendario se manejan
 * como texto AAAA-MM-DD y las horas como HH:mm; los instantes (slots, inicio, expiraEn) como Date UTC.
 */
export const ZONA = 'America/Lima';
const OFFSET = '-05:00';

const formatoFecha = new Intl.DateTimeFormat('en-CA', { timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit' });
const formatoHora = new Intl.DateTimeFormat('en-GB', { timeZone: ZONA, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

export const FECHA_RE = /^\d{4}-\d{2}-\d{2}$/;
export const HORA_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Fecha de calendario (AAAA-MM-DD) de un instante en Lima. */
export function fechaLima(instante = new Date()) {
  return formatoFecha.format(instante);
}

/** Hora (HH:mm) de un instante en Lima. */
export function horaLima(instante = new Date()) {
  return formatoHora.format(instante);
}

/** Instante UTC de una fecha y hora de Lima. */
export function instante(fecha, hora) {
  return new Date(`${fecha}T${hora}:00${OFFSET}`);
}

export function esFechaValida(fecha) {
  if (!FECHA_RE.test(fecha ?? '')) return false;
  const d = new Date(`${fecha}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === fecha;
}

/** Suma días a una fecha AAAA-MM-DD. */
export function sumarDias(fecha, dias) {
  const d = new Date(`${fecha}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

/** Día de la semana ISO (1 = lunes … 7 = domingo) de una fecha AAAA-MM-DD. */
export function diaSemana(fecha) {
  const dia = new Date(`${fecha}T00:00:00Z`).getUTCDay();
  return dia === 0 ? 7 : dia;
}

/** Lunes de la semana de la fecha. */
export function lunesDe(fecha) {
  return sumarDias(fecha, 1 - diaSemana(fecha));
}

export function horaAMinutos(hora) {
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + m;
}

export function minutosAHora(minutos) {
  const h = String(Math.floor(minutos / 60)).padStart(2, '0');
  const m = String(minutos % 60).padStart(2, '0');
  return `${h}:${m}`;
}

/** Primer y último día (inclusive) del mes de la fecha. */
export function mesDe(fecha) {
  const [anio, mes] = fecha.split('-').map(Number);
  const desde = `${anio}-${String(mes).padStart(2, '0')}-01`;
  const ultimo = new Date(Date.UTC(anio, mes, 0)).getUTCDate();
  return { desde, hasta: `${desde.slice(0, 8)}${String(ultimo).padStart(2, '0')}` };
}
