import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Rol, Usuario } from './models';

const CLAVE = 'medifast.sesion';

interface Sesion { token: string; usuario: Usuario }

/** Sesión con JWT guardada en sessionStorage (se pierde al cerrar la pestaña, como la sesión HTTP de medifast). */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly sesion = signal<Sesion | null>(this.leer());

  readonly usuario = computed(() => this.sesion()?.usuario ?? null);
  readonly token = computed(() => this.sesion()?.token ?? null);
  readonly autenticado = computed(() => !!this.sesion());

  private leer(): Sesion | null {
    try {
      const sesion = JSON.parse(sessionStorage.getItem(CLAVE) ?? 'null') as Sesion | null;
      if (!sesion) return null;
      const { exp } = JSON.parse(atob(sesion.token.split('.')[1]));
      return exp * 1000 > Date.now() ? sesion : null;
    } catch {
      return null;
    }
  }

  async login(numeroDocumento: string, contrasena: string) {
    const sesion = await firstValueFrom(this.http.post<Sesion>('/api/auth/login', { numeroDocumento, contrasena }));
    sessionStorage.setItem(CLAVE, JSON.stringify(sesion));
    this.sesion.set(sesion);
    return sesion.usuario;
  }

  registrar(datos: Record<string, unknown>) {
    return firstValueFrom(this.http.post<{ message: string }>('/api/auth/register', datos));
  }

  actualizarNombre(nombres: string, apellidos: string) {
    const actual = this.sesion();
    if (!actual) return;
    const sesion = { ...actual, usuario: { ...actual.usuario, nombres, apellidos } };
    sessionStorage.setItem(CLAVE, JSON.stringify(sesion));
    this.sesion.set(sesion);
  }

  /** Pantalla principal de cada rol (RF07): P2 o P7. */
  inicio(rol: Rol | undefined = this.usuario()?.rol) {
    return rol === 'MEDICO' ? '/medico/agenda' : rol === 'PACIENTE' ? '/paciente/reservar' : '/login';
  }

  async logout(motivo?: 'expirada') {
    if (this.sesion() && !motivo) {
      await firstValueFrom(this.http.post('/api/auth/logout', {})).catch(() => undefined);
    }
    sessionStorage.removeItem(CLAVE);
    this.sesion.set(null);
    await this.router.navigate(['/login'], { queryParams: motivo ? { sesion: motivo } : { salir: 1 } });
  }
}
