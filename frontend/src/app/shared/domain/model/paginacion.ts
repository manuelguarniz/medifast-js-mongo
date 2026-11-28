/** Página de un listado, tal como la devuelve el API (backend: shared/domain/dto/paginacion.js). */
export interface Paginacion {
  actual: number;
  totalPaginas: number;
  totalFilas: number;
  porPagina: number;
  inicio: number;
  fin: number;
}
