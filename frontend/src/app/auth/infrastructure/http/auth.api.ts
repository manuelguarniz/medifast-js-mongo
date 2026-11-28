import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Sesion } from '../../domain/model/usuario';

/** /api/auth */
@Injectable({ providedIn: 'root' })
export class AuthApi {
  private readonly http = inject(HttpClient);
  login = (numeroDocumento: string, contrasena: string) =>
    firstValueFrom(this.http.post<Sesion>('/api/auth/login', { numeroDocumento, contrasena }));
  registrar = (datos: Record<string, unknown>) => firstValueFrom(this.http.post<{ message: string }>('/api/auth/register', datos));
  logout = () => firstValueFrom(this.http.post('/api/auth/logout', {}));
}
