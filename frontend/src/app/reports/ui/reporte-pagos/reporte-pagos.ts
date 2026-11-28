import { Component, DestroyRef, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { ReporteService } from '../../application/reporte.service';
import { ReportePagos as Reporte } from '../../domain/model/reporte';
import { fechaHora, fechaNumerica } from '../../../shared/domain/model/fechas';
import { leerError } from '../../../shared/infrastructure/http/http';
import { numeroCita, TIPO_CITA, tipoCita } from '../../../appointments/domain/model/etiquetas';
import { soles } from '../../../shared/domain/model/formato';
import { Rango, RangoFechas } from '../rango-fechas/rango-fechas';

/** P10 — Reporte de pagos validados por período: cantidad, total y ticket promedio (RF09). */
@Component({
  selector: 'app-reporte-pagos',
  imports: [RouterLink, MatButtonModule, MatIconModule, MatTableModule, MatPaginatorModule, MatProgressBarModule, RangoFechas],
  template: `
    <div class="pagina">
      <div class="cabecera">
        <div>
          <p class="eyebrow">Reportes</p>
          <h1 class="titulo">Reporte de pagos</h1>
          <p class="subtitulo">Pagos validados del {{ fechaNumerica(r()?.filtros?.desde ?? '') }} al {{ fechaNumerica(r()?.filtros?.hasta ?? '') }}</p>
        </div>
        <button mat-flat-button (click)="exportar()" [disabled]="!r()?.cantidad"><mat-icon>download</mat-icon> Exportar Excel</button>
      </div>

      <section class="tarjeta filtros">
        @if (r()) { <app-rango-fechas [valor]="r()!.filtros" [finSemana]="7" (cambio)="filtrar($event)" /> }
      </section>

      @if (cargando()) { <mat-progress-bar mode="indeterminate" /> }
      @if (error()) { <div class="alerta error"><mat-icon>error</mat-icon>{{ error() }}</div> }

      @if (r(); as r) {
        <div class="grid-kpi tres">
          <div class="kpi"><div class="etiqueta">Pagos validados <mat-icon>receipt_long</mat-icon></div><div class="valor">{{ r.cantidad }}</div><div class="nota">En el período</div></div>
          <div class="kpi"><div class="etiqueta">Total recaudado <mat-icon>payments</mat-icon></div><div class="valor">{{ soles(r.total) }}</div><div class="nota">Yape (simulado)</div></div>
          <div class="kpi"><div class="etiqueta">Ticket promedio <mat-icon>analytics</mat-icon></div><div class="valor">{{ soles(r.ticketPromedio) }}</div><div class="nota">Por pago</div></div>
        </div>

        <section class="tarjeta tabla">
          @if (r.filas.length) {
            <div class="tabla-scroll">
              <table mat-table [dataSource]="r.filas">
                <ng-container matColumnDef="validado"><th mat-header-cell *matHeaderCellDef>Validado</th><td mat-cell *matCellDef="let c" class="mono">{{ fechaHora(c.pago.validadoEn) }}</td></ng-container>
                <ng-container matColumnDef="numero"><th mat-header-cell *matHeaderCellDef>Cita</th><td mat-cell *matCellDef="let c" class="mono">{{ numeroCita(c.numero) }}</td></ng-container>
                <ng-container matColumnDef="paciente"><th mat-header-cell *matHeaderCellDef>Paciente</th><td mat-cell *matCellDef="let c"><a [routerLink]="['/medico/citas', c.id]">{{ c.paciente.nombres }} {{ c.paciente.apellidos }}</a></td></ng-container>
                <ng-container matColumnDef="tipo"><th mat-header-cell *matHeaderCellDef>Tipo</th><td mat-cell *matCellDef="let c">{{ tipoCita(c.tipoCita) }}</td></ng-container>
                <ng-container matColumnDef="operacion"><th mat-header-cell *matHeaderCellDef>N.º operación</th><td mat-cell *matCellDef="let c" class="mono">{{ c.pago.nroOperacion ?? '—' }}</td></ng-container>
                <ng-container matColumnDef="monto"><th mat-header-cell *matHeaderCellDef class="der">Monto</th><td mat-cell *matCellDef="let c" class="mono der">{{ soles(c.pago.monto) }}</td><td mat-footer-cell *matFooterCellDef class="mono der"><strong>{{ soles(r.total) }}</strong></td></ng-container>
                <tr mat-header-row *matHeaderRowDef="columnas"></tr>
                <tr mat-row *matRowDef="let row; columns: columnas"></tr>
              </table>
            </div>
            <div class="total">Total del período: <strong>{{ soles(r.total) }}</strong></div>
            <mat-paginator [length]="r.paginacion.totalFilas" [pageSize]="r.paginacion.porPagina" [pageIndex]="r.paginacion.actual - 1" [hidePageSize]="true" (page)="pagina($event)" />
          } @else {
            <div class="vacio"><mat-icon>search_off</mat-icon><h3>No hay pagos validados en este período</h3></div>
          }
        </section>
      }
    </div>
  `,
  styleUrl: '../reportes.scss',
})
export class ReportePagos {
  private readonly reportes = inject(ReporteService);
  private readonly router = inject(Router);
  protected readonly TIPO_CITA = TIPO_CITA;
  protected readonly tipoCita = tipoCita;
  protected readonly numeroCita = numeroCita;
  protected readonly fechaNumerica = fechaNumerica;
  protected readonly fechaHora = fechaHora;
  protected readonly soles = soles;
  protected readonly columnas = ['validado', 'numero', 'paciente', 'tipo', 'operacion', 'monto'];
  protected readonly r = signal<Reporte | null>(null);
  protected readonly cargando = signal(false);
  protected readonly error = signal('');
  private query: Record<string, string> = {};

  constructor() {
    inject(ActivatedRoute).queryParams.pipe(takeUntilDestroyed(inject(DestroyRef))).subscribe((q) => {
      this.query = q;
      void this.cargar();
    });
  }

  private async cargar() {
    this.cargando.set(true);
    this.error.set('');
    try {
      const { desde = '', hasta = '', pagina } = this.query;
      this.r.set(await this.reportes.pagos({ desde, hasta, pagina: Number(pagina) || 1 }));
    } catch (e) {
      const err = leerError(e);
      this.error.set(err.errors ? Object.values(err.errors).join(' ') : err.message);
    } finally {
      this.cargando.set(false);
    }
  }

  filtrar(rango: Rango) {
    void this.router.navigate([], { queryParams: { ...rango, pagina: null }, queryParamsHandling: 'merge' });
  }
  pagina(e: PageEvent) {
    void this.router.navigate([], { queryParams: { pagina: e.pageIndex + 1 }, queryParamsHandling: 'merge' });
  }
  async exportar() {
    const f = this.r()!.filtros;
    await this.reportes.exportarPagos(f).catch((e) => this.error.set(leerError(e).message));
  }
}
