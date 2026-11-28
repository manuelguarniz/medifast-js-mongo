import { HttpErrorResponse, HttpParams } from '@angular/common/http';
import { ApiError } from '../../domain/model/api-error';

export type Parametros = Record<string, string | number | null | undefined>;

/** Query string sin valores vacíos. */
export const parametros = (p: Parametros = {}) =>
  new HttpParams({ fromObject: Object.fromEntries(Object.entries(p).filter(([, v]) => v != null && v !== '')) as Record<string, string> });

/** Mensaje y errores por campo de una respuesta de error del API. */
export function leerError(error: unknown): ApiError {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) return { message: 'No se pudo conectar con el servidor.' };
    const body = error.error as ApiError | null;
    if (body && typeof body === 'object' && 'message' in body) return body;
  }
  return { message: 'Ocurrió un error inesperado. Inténtalo de nuevo.' };
}
