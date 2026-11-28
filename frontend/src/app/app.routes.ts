import { Routes } from '@angular/router';
import { invitadoGuard, rolGuard } from './auth/infrastructure/web/guards';
import { Shell } from './shared/ui/shell/shell';

/** P0–P10 (README §2.1). Las páginas se cargan bajo demanda. */
export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  { path: 'login', canActivate: [invitadoGuard], title: 'Iniciar sesión · MEDIFAST', loadComponent: () => import('./auth/ui/login/login').then((m) => m.Login) },
  { path: 'registro', canActivate: [invitadoGuard], title: 'Crear cuenta · MEDIFAST', loadComponent: () => import('./auth/ui/registro/registro').then((m) => m.Registro) },
  {
    path: 'paciente',
    component: Shell,
    canActivate: [rolGuard('PACIENTE')],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'reservar' },
      { path: 'reservar', title: 'Reservar cita · MEDIFAST', loadComponent: () => import('./appointments/ui/reservar/reservar').then((m) => m.Reservar) },
      { path: 'pago/:id', title: 'Pago · MEDIFAST', loadComponent: () => import('./payments/ui/pago/pago').then((m) => m.Pago) },
      { path: 'confirmacion/:id', title: 'Confirmación · MEDIFAST', loadComponent: () => import('./appointments/ui/confirmacion/confirmacion').then((m) => m.Confirmacion) },
      { path: 'citas', title: 'Mis citas · MEDIFAST', loadComponent: () => import('./appointments/ui/mis-citas/mis-citas').then((m) => m.MisCitas) },
      { path: 'perfil', title: 'Mi perfil · MEDIFAST', loadComponent: () => import('./users/ui/perfil/perfil').then((m) => m.Perfil) },
    ],
  },
  {
    path: 'medico',
    component: Shell,
    canActivate: [rolGuard('MEDICO')],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'agenda' },
      { path: 'agenda', title: 'Agenda · MEDIFAST', loadComponent: () => import('./appointments/ui/agenda/agenda').then((m) => m.Agenda) },
      { path: 'citas/:id', title: 'Detalle de cita · MEDIFAST', loadComponent: () => import('./appointments/ui/detalle-cita/detalle-cita').then((m) => m.DetalleCita) },
      { path: 'reportes/citas', title: 'Reporte de citas · MEDIFAST', loadComponent: () => import('./reports/ui/reporte-citas/reporte-citas').then((m) => m.ReporteCitas) },
      { path: 'reportes/pagos', title: 'Reporte de pagos · MEDIFAST', loadComponent: () => import('./reports/ui/reporte-pagos/reporte-pagos').then((m) => m.ReportePagos) },
    ],
  },
  { path: '**', redirectTo: 'login' },
];
