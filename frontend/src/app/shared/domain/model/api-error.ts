/** Forma de los errores del API: mensaje general y errores por campo. */
export interface ApiError {
  message: string;
  errors?: Record<string, string>;
  code?: string;
  data?: { citaId?: string };
}
