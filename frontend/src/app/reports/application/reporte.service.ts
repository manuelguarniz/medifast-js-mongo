import { inject, Injectable } from '@angular/core';
import { ReporteApi } from '../infrastructure/http/reporte.api';
import { FiltroReporte } from '../domain/model/reporte';

/** Reportes de citas y pagos con exportación a Excel (RF09). */
@Injectable({ providedIn: 'root' })
export class ReporteService {
  private readonly api = inject(ReporteApi);
  citas = (f: FiltroReporte) => this.api.citas(f);
  pagos = (f: FiltroReporte) => this.api.pagos(f);
  exportarCitas = (f: FiltroReporte) => this.api.exportarCitas(f);
  exportarPagos = (f: FiltroReporte) => this.api.exportarPagos(f);
}
