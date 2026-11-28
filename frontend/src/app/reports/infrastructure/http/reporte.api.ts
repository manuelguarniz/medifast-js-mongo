import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { parametros } from '../../../shared/infrastructure/http/http';
import { ArchivosApi } from '../../../shared/infrastructure/http/archivos.api';
import { FiltroReporte, ReporteCitas, ReportePagos } from '../../domain/model/reporte';

const query = (f: FiltroReporte) => parametros({ desde: f.desde, hasta: f.hasta, estado: f.estado, pagina: f.pagina });

/** /api/medico/reportes */
@Injectable({ providedIn: 'root' })
export class ReporteApi {
  private readonly http = inject(HttpClient);
  private readonly archivos = inject(ArchivosApi);
  citas = (f: FiltroReporte) => firstValueFrom(this.http.get<ReporteCitas>('/api/medico/reportes/citas', { params: query(f) }));
  pagos = (f: FiltroReporte) => firstValueFrom(this.http.get<ReportePagos>('/api/medico/reportes/pagos', { params: query(f) }));
  exportarCitas = (f: FiltroReporte) => this.archivos.descargar('/api/medico/reportes/citas.xlsx', { desde: f.desde, hasta: f.hasta, estado: f.estado });
  exportarPagos = (f: FiltroReporte) => this.archivos.descargar('/api/medico/reportes/pagos.xlsx', { desde: f.desde, hasta: f.hasta });
}
