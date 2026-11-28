import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../../application/auth.service';

/** Agrega el JWT a /api y cierra la sesión si el API responde 401 (token vencido). */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const token = auth.token();
  const peticion = token && req.url.startsWith('/api') ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
  return next(peticion).pipe(
    catchError((error) => {
      if (error.status === 401 && token && !req.url.endsWith('/auth/login')) void auth.logout('expirada');
      return throwError(() => error);
    }),
  );
};
