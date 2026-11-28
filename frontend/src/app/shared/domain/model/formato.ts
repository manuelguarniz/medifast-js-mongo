/** Formatos de presentación comunes. */
export const soles = (monto: number | null | undefined) => (monto == null ? '—' : `S/ ${monto.toFixed(2)}`);
export const iniciales = (nombres: string, apellidos: string) => `${nombres.charAt(0)}${apellidos.charAt(0)}`.toUpperCase();
