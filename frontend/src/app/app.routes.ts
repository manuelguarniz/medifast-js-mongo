import { Routes } from '@angular/router';
import { invitadoGuard, rolGuard } from './core/guards';
import { Shell } from './shared/shell';

/** P0–P10 (README §2.1). Las páginas se cargan bajo demanda. */
export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  { path: 'login', canActivate: [invitadoGuard], title: 'Iniciar sesión · MEDIFAST', loadComponent: () => import('./pages/auth/login').then((m) => m.Login) },
  { path: 'registro', canActivate: [invitadoGuard], title: 'Crear cuenta · MEDIFAST', loadComponent: () => import('./pages/auth/registro').then((m) => m.Registro) },
  {
    path: 'paciente',
    component: Shell,
    canActivate: [rolGuard('PACIENTE')],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'reservar' },
      { path: 'reservar', title: 'Reservar cita · MEDIFAST', loadComponent: () => import('./pages/paciente/reservar').then((m) => m.Reservar) },
      { path: 'pago/:id', title: 'Pago · MEDIFAST', loadComponent: () => import('./pages/paciente/pago').then((m) => m.Pago) },
      { path: 'confirmacion/:id', title: 'Confirmación · MEDIFAST', loadComponent: () => import('./pages/paciente/confirmacion').then((m) => m.Confirmacion) },
      { path: 'citas', title: 'Mis citas · MEDIFAST', loadComponent: () => import('./pages/paciente/mis-citas').then((m) => m.MisCitas) },
      { path: 'perfil', title: 'Mi perfil · MEDIFAST', loadComponent: () => import('./pages/paciente/perfil').then((m) => m.Perfil) },
    ],
  },
  {
    path: 'medico',
    component: Shell,
    canActivate: [rolGuard('MEDICO')],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'agenda' },
      { path: 'agenda', title: 'Agenda · MEDIFAST', loadComponent: () => import('./pages/medico/agenda').then((m) => m.Agenda) },
      { path: 'citas/:id', title: 'Detalle de cita · MEDIFAST', loadComponent: () => import('./pages/medico/detalle-cita').then((m) => m.DetalleCita) },
      { path: 'reportes/citas', title: 'Reporte de citas · MEDIFAST', loadComponent: () => import('./pages/medico/reporte-citas').then((m) => m.ReporteCitas) },
      { path: 'reportes/pagos', title: 'Reporte de pagos · MEDIFAST', loadComponent: () => import('./pages/medico/reporte-pagos').then((m) => m.ReportePagos) },
    ],
  },
  { path: '**', redirectTo: 'login' },
];
