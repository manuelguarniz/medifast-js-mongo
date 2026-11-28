import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../../application/auth.service';
import { Rol } from '../../domain/model/usuario';

/** RF07: /paciente/** exige PACIENTE y /medico/** exige MEDICO; sin sesión va al login. */
export const rolGuard = (rol: Rol): CanActivateFn => () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const usuario = auth.usuario();
  if (!usuario) return router.createUrlTree(['/login']);
  return usuario.rol === rol ? true : router.createUrlTree([auth.inicio()]);
};

/** Login y registro: con sesión activa redirige a la pantalla principal del rol. */
export const invitadoGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.autenticado() ? inject(Router).createUrlTree([auth.inicio()]) : true;
};
