import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Cita } from '../../../appointments/domain/model/cita';
import { ArchivosApi } from '../../../shared/infrastructure/http/archivos.api';

/** /api/citas/:id/pago (multipart). */
@Injectable({ providedIn: 'root' })
export class PagoApi {
  private readonly http = inject(HttpClient);
  private readonly archivos = inject(ArchivosApi);
  /** Abre la constancia en otra pestaña (RF12). */
  verConstancia = (citaId: string) => this.archivos.descargar(`/api/citas/${citaId}/constancia`, {}, true);
  pagar(id: string, comprobante: File, nroOperacion: string) {
    const form = new FormData();
    form.append('comprobante', comprobante);
    if (nroOperacion) form.append('nroOperacion', nroOperacion);
    return firstValueFrom(this.http.post<Cita>(`/api/citas/${id}/pago`, form));
  }
}
