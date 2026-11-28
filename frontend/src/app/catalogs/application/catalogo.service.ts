import { inject, Injectable } from '@angular/core';
import { CatalogoApi } from '../infrastructure/http/catalogo.api';

/** Catálogo para reservar: especialidades y médicos (RF05). */
@Injectable({ providedIn: 'root' })
export class CatalogoService {
  private readonly api = inject(CatalogoApi);
  especialidades = () => this.api.especialidades();
  medicos = (especialidad: string) => this.api.medicos(especialidad);
}
