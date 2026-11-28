import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthApi } from '../infrastructure/http/auth.api';
import { sesionStorage } from '../infrastructure/storage/sesion.storage';
import { inicioDelRol, Rol, Sesion } from '../domain/model/usuario';

/** Estado de la sesión (JWT + usuario) y casos de uso de autenticación (RF02, RF07). */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(AuthApi);
  private readonly router = inject(Router);
  private readonly sesion = signal<Sesion | null>(sesionStorage.leer());

  readonly usuario = computed(() => this.sesion()?.usuario ?? null);
  readonly token = computed(() => this.sesion()?.token ?? null);
  readonly autenticado = computed(() => !!this.sesion());

  async login(numeroDocumento: string, contrasena: string) {
    const sesion = await this.api.login(numeroDocumento, contrasena);
    sesionStorage.guardar(sesion);
    this.sesion.set(sesion);
    return sesion.usuario;
  }

  registrar(datos: Record<string, unknown>) {
    return this.api.registrar(datos);
  }

  /** Mantiene el nombre de la barra al día después de editar el perfil. */
  actualizarNombre(nombres: string, apellidos: string) {
    const actual = this.sesion();
    if (!actual) return;
    const sesion = { ...actual, usuario: { ...actual.usuario, nombres, apellidos } };
    sesionStorage.guardar(sesion);
    this.sesion.set(sesion);
  }

  inicio(rol: Rol | undefined = this.usuario()?.rol) {
    return inicioDelRol(rol);
  }

  async logout(motivo?: 'expirada') {
    if (this.sesion() && !motivo) await this.api.logout().catch(() => undefined);
    sesionStorage.borrar();
    this.sesion.set(null);
    await this.router.navigate(['/login'], { queryParams: motivo ? { sesion: motivo } : { salir: 1 } });
  }
}
