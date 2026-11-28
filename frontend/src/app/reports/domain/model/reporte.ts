import { Cita, EstadoCita } from '../../../appointments/domain/model/cita';
import { Paginacion } from '../../../shared/domain/model/paginacion';

/** Período de un reporte (fechas AAAA-MM-DD inclusivas). */
export interface Rango { desde: string; hasta: string }

/** P9 — Reporte de citas (RF09). */
export interface ReporteCitas {
  filtros: Rango & { estado: EstadoCita | null };
  total: number;
  totales: Record<EstadoCita, number>;
  porcentajes: { atendidas: number; canceladas: number; noAsistieron: number };
  filas: Cita[];
  paginacion: Paginacion;
}

/** P10 — Reporte de pagos validados (RF09). */
export interface ReportePagos {
  filtros: Rango;
  cantidad: number;
  total: number;
  ticketPromedio: number;
  filas: Cita[];
  paginacion: Paginacion;
}

/** Filtros de P9/P10: período, estado (solo citas) y página. */
export type FiltroReporte = Rango & { estado?: string | null; pagina?: number };
