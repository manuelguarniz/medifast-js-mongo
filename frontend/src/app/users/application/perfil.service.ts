import { inject, Injectable } from '@angular/core';
import { PerfilApi } from '../infrastructure/http/perfil.api';
import { AuthService } from '../../auth/application/auth.service';
import { CambioContrasena, Perfil } from '../domain/model/perfil';

/** "Mi perfil" (RF11): al guardar, actualiza también el nombre de la sesión. */
@Injectable({ providedIn: 'root' })
export class PerfilService {
  private readonly api = inject(PerfilApi);
  private readonly auth = inject(AuthService);

  obtener = () => this.api.obtener();

  async actualizar(datos: Partial<Perfil>) {
    const perfil = await this.api.actualizar(datos);
    this.auth.actualizarNombre(perfil.nombres, perfil.apellidos);
    return perfil;
  }

  cambiarContrasena = (datos: CambioContrasena) => this.api.cambiarContrasena(datos);
}
