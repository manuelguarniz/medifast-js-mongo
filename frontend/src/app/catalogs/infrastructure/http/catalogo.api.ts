import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { parametros } from '../../../shared/infrastructure/http/http';
import { Especialidad, InfoConsultorio, MedicoResumen } from '../../domain/model/catalogo';

/** /api/consultorio, /api/especialidades, /api/medicos */
@Injectable({ providedIn: 'root' })
export class CatalogoApi {
  private readonly http = inject(HttpClient);
  consultorio = () => firstValueFrom(this.http.get<InfoConsultorio>('/api/consultorio'));
  especialidades = () => firstValueFrom(this.http.get<Especialidad[]>('/api/especialidades'));
  medicos = (especialidad: string) =>
    firstValueFrom(this.http.get<MedicoResumen[]>('/api/medicos', { params: parametros({ especialidad }) }));
}
