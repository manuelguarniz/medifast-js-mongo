import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { BreakpointObserver } from '@angular/cdk/layout';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { AuthService } from '../core/auth.service';

interface Enlace { ruta: string; texto: string; icono: string }

const MENU: Record<string, Enlace[]> = {
  PACIENTE: [
    { ruta: '/paciente/reservar', texto: 'Reservar cita', icono: 'event_available' },
    { ruta: '/paciente/citas', texto: 'Mis citas', icono: 'calendar_month' },
    { ruta: '/paciente/perfil', texto: 'Mi perfil', icono: 'person' },
  ],
  MEDICO: [
    { ruta: '/medico/agenda', texto: 'Agenda', icono: 'today' },
    { ruta: '/medico/reportes/citas', texto: 'Reporte de citas', icono: 'bar_chart' },
    { ruta: '/medico/reportes/pagos', texto: 'Reporte de pagos', icono: 'payments' },
  ],
};

/** Layout común: barra superior con el menú según el rol; en móvil, menú lateral. */
@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MatToolbarModule, MatSidenavModule, MatListModule, MatIconModule, MatButtonModule],
  template: `
    <mat-sidenav-container class="contenedor">
      <mat-sidenav #nav mode="over" position="end" [opened]="abierto()" (closedStart)="abierto.set(false)">
        <div class="nav-cabecera">
          <strong>{{ nombre() }}</strong>
          <span>{{ usuario()?.rol === 'MEDICO' ? usuario()?.especialidad : 'Paciente' }}</span>
        </div>
        <mat-nav-list>
          @for (e of enlaces(); track e.ruta) {
            <a mat-list-item [routerLink]="e.ruta" routerLinkActive="activo" (click)="abierto.set(false)">
              <mat-icon matListItemIcon>{{ e.icono }}</mat-icon>
              <span matListItemTitle>{{ e.texto }}</span>
            </a>
          }
          <a mat-list-item (click)="salir()">
            <mat-icon matListItemIcon>logout</mat-icon>
            <span matListItemTitle>Salir</span>
          </a>
        </mat-nav-list>
      </mat-sidenav>

      <mat-sidenav-content>
        <mat-toolbar class="barra">
          <a class="marca" [routerLink]="auth.inicio()">
            <span class="logo"><mat-icon>monitor_heart</mat-icon></span>
            <span class="marca-texto"><strong>MEDIFAST</strong><small>Consultorio Medifast</small></span>
          </a>
          <span class="espacio"></span>
          @if (escritorio()) {
            <nav class="enlaces">
              @for (e of enlaces(); track e.ruta) {
                <a [routerLink]="e.ruta" routerLinkActive="activo">{{ e.texto }}</a>
              }
              <span class="separador"></span>
              <span class="usuario">{{ nombre() }}</span>
              <button type="button" class="salir" (click)="salir()">Salir</button>
            </nav>
          } @else {
            <button mat-icon-button (click)="abierto.set(true)" aria-label="Abrir menú"><mat-icon>menu</mat-icon></button>
          }
        </mat-toolbar>
        <main><router-outlet /></main>
        <footer>Consultorio Medifast · Dr. Moisés Barrantes Cabrera · Trujillo, Perú</footer>
      </mat-sidenav-content>
    </mat-sidenav-container>
  `,
  styles: `
    .contenedor { min-height: 100vh; background: var(--mf-fondo); }
    mat-sidenav-content { display: flex; flex-direction: column; min-height: 100vh; }
    main { flex: 1; }
    .barra { background: var(--mf-verde); color: #fff; height: 72px; padding: 0 clamp(16px, 3vw, 32px); position: sticky; top: 0; z-index: 10; }
    .marca { display: flex; align-items: center; gap: 10px; color: inherit; text-decoration: none; }
    .logo { display: grid; place-items: center; width: 40px; height: 40px; border-radius: 10px; background: #a7f3d0; color: var(--mf-verde); }
    .marca-texto { display: flex; flex-direction: column; line-height: 1.15; }
    .marca-texto strong { font-size: 19px; font-weight: 800; }
    .marca-texto small { font-size: 12px; opacity: .85; font-weight: 500; }
    .espacio { flex: 1; }
    .enlaces { display: flex; align-items: center; gap: 22px; font-size: 15px; }
    .enlaces a { color: #fff; text-decoration: none; font-weight: 500; padding: 24px 0 21px; border-bottom: 3px solid transparent; }
    .enlaces a.activo { color: #a7f3d0; border-bottom-color: #a7f3d0; }
    .separador { width: 1px; height: 28px; background: rgba(255,255,255,.3); }
    .usuario { font-weight: 600; }
    .salir { background: none; border: 0; color: #fff; font: inherit; font-weight: 500; cursor: pointer; }
    mat-sidenav { width: 280px; }
    .nav-cabecera { padding: 24px 16px 12px; display: flex; flex-direction: column; gap: 2px; border-bottom: 1px solid var(--mf-borde); }
    .nav-cabecera span { color: var(--mf-gris); font-size: 13px; }
    mat-nav-list a.activo { background: var(--mf-verde-suave); color: var(--mf-verde); }
    .barra button { color: #fff; }
    footer { text-align: center; color: var(--mf-gris); padding: 24px 16px; border-top: 1px solid var(--mf-borde); font-size: 14px; }
  `,
})
export class Shell {
  protected readonly auth = inject(AuthService);
  protected readonly usuario = this.auth.usuario;
  protected readonly abierto = signal(false);
  protected readonly escritorio = toSignal(
    inject(BreakpointObserver).observe('(min-width: 900px)').pipe(map((r) => r.matches)),
    { initialValue: true },
  );
  protected readonly enlaces = computed(() => MENU[this.usuario()?.rol ?? ''] ?? []);
  protected readonly nombre = computed(() => {
    const u = this.usuario();
    if (!u) return '';
    const corto = `${u.nombres.split(' ')[0]} ${u.apellidos.split(' ')[0]}`;
    return u.rol === 'MEDICO' ? `Dr. ${corto}` : corto;
  });

  salir() {
    this.abierto.set(false);
    void this.auth.logout();
  }
}
