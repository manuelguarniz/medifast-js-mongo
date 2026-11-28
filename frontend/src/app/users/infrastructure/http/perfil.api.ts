import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { CambioContrasena, Perfil } from '../../domain/model/perfil';

/** /api/paciente/perfil y /api/paciente/contrasena */
@Injectable({ providedIn: 'root' })
export class PerfilApi {
  private readonly http = inject(HttpClient);
  obtener = () => firstValueFrom(this.http.get<Perfil>('/api/paciente/perfil'));
  actualizar = (datos: Partial<Perfil>) => firstValueFrom(this.http.put<Perfil>('/api/paciente/perfil', datos));
  cambiarContrasena = (datos: CambioContrasena) => firstValueFrom(this.http.put<{ message: string }>('/api/paciente/contrasena', datos));
}
