/** Fechas de calendario (AAAA-MM-DD) y su presentación en español del Perú. */
const enUtc = (fecha: string) => new Date(`${fecha}T12:00:00Z`);
export const capitalizar = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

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

/** "Noviembre de 2026" */
export const mesAnio = (fecha: string) =>
  capitalizar(new Intl.DateTimeFormat('es-PE', { timeZone: 'UTC', month: 'long', year: 'numeric' }).format(enUtc(fecha)));

/** "nov" */
export const mesCorto = (fecha: string) =>
  new Intl.DateTimeFormat('es-PE', { timeZone: 'UTC', month: 'short' }).format(enUtc(fecha)).replace('.', '');

export const fechaNumerica = (fecha: string) => fecha.split('-').reverse().join('/');

export const fechaHora = (iso: string | null | undefined) =>
  iso ? new Intl.DateTimeFormat('es-PE', { timeZone: 'America/Lima', dateStyle: 'short', timeStyle: 'short' }).format(new Date(iso)) : '—';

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
/** Día de la semana ISO: 1 = lunes … 7 = domingo. */
export const diaSemana = (fecha: string) => enUtc(fecha).getUTCDay() || 7;
