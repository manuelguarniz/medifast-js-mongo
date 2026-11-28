import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { parametros } from '../../../shared/infrastructure/http/http';
import { AccionMedico, Agenda, Cita, DetalleCita } from '../../domain/model/cita';

/** /api/medico/agenda y /api/medico/citas/:id */
@Injectable({ providedIn: 'root' })
export class AgendaApi {
  private readonly http = inject(HttpClient);
  agenda = (vista: string, fecha?: string, estado?: string | null) =>
    firstValueFrom(this.http.get<Agenda>('/api/medico/agenda', { params: parametros({ vista, fecha, estado }) }));
  detalle = (id: string) => firstValueFrom(this.http.get<DetalleCita>(`/api/medico/citas/${id}`));
  accion = (id: string, accion: AccionMedico, observacion?: string) =>
    firstValueFrom(this.http.patch<Cita>(`/api/medico/citas/${id}/${accion}`, observacion ? { observacion } : {}));
}
