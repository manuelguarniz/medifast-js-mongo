import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { parametros } from '../../../shared/infrastructure/http/http';
import { ArchivosApi } from '../../../shared/infrastructure/http/archivos.api';
import { Cita, Disponibilidad, MisCitas } from '../../domain/model/cita';

/** /api/paciente/disponibilidad y /api/citas (paciente). */
@Injectable({ providedIn: 'root' })
export class CitasApi {
  private readonly http = inject(HttpClient);
  private readonly archivos = inject(ArchivosApi);
  disponibilidad = (medicoId: string, fecha?: string) =>
    firstValueFrom(this.http.get<Disponibilidad>('/api/paciente/disponibilidad', { params: parametros({ medicoId, fecha }) }));
  reservar = (medicoId: string, fecha: string, horaInicio: string) =>
    firstValueFrom(this.http.post<Cita>('/api/citas', { medicoId, fecha, horaInicio }));
  misCitas = (pagina = 1) => firstValueFrom(this.http.get<MisCitas>('/api/citas', { params: parametros({ pagina }) }));
  descargarConfirmacion = (id: string) => this.archivos.descargar(`/api/citas/${id}/pdf`);
  cita = (id: string) => firstValueFrom(this.http.get<{ cita: Cita; yapeNumero: string }>(`/api/citas/${id}`));
}
