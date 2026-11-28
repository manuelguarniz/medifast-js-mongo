import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatTableModule } from '@angular/material/table';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { ReporteService } from '../../application/reporte.service';
import { ReporteCitas as Reporte } from '../../domain/model/reporte';
import { ESTADO_CITA, ESTADOS_CITA, numeroCita, TIPO_CITA, tipoCita } from '../../../appointments/domain/model/etiquetas';
import { fechaNumerica } from '../../../shared/domain/model/fechas';
import { leerError } from '../../../shared/infrastructure/http/http';
import { EstadoChip } from '../../../appointments/ui/estado-chip/estado-chip';
import { Rango, RangoFechas } from '../rango-fechas/rango-fechas';

/** P9 — Reporte de citas por día, semana o estado, con indicadores y Excel (RF09). */
@Component({
  selector: 'app-reporte-citas',
  imports: [RouterLink, MatButtonModule, MatIconModule, MatSelectModule, MatFormFieldModule, MatTableModule, MatPaginatorModule, MatProgressBarModule, EstadoChip, RangoFechas],
  template: `
    <div class="pagina">
      <div class="cabecera">
        <div>
          <p class="eyebrow">Reportes</p>
          <h1 class="titulo">Reporte de citas</h1>
          <p class="subtitulo">Del {{ fechaNumerica(r()?.filtros?.desde ?? '') }} al {{ fechaNumerica(r()?.filtros?.hasta ?? '') }} · {{ estado() ? ESTADO_CITA[estado()!] : 'Todos los estados' }}</p>
        </div>
        <button mat-flat-button (click)="exportar()" [disabled]="!r()?.total"><mat-icon>download</mat-icon> Exportar Excel</button>
      </div>

      <section class="tarjeta filtros">
        @if (r()) { <app-rango-fechas [valor]="r()!.filtros" (cambio)="filtrar($event)" /> }
        <mat-form-field appearance="outline" subscriptSizing="dynamic" class="estado">
          <mat-label>Estado</mat-label>
          <mat-select [value]="estado()" (selectionChange)="ir({ estado: $event.value, pagina: null })">
            <mat-option [value]="null">Todos los estados</mat-option>
            @for (e of ESTADOS; track e) { <mat-option [value]="e">{{ ESTADO_CITA[e] }}</mat-option> }
          </mat-select>
        </mat-form-field>
      </section>

      @if (cargando()) { <mat-progress-bar mode="indeterminate" /> }
      @if (error()) { <div class="alerta error"><mat-icon>error</mat-icon>{{ error() }}</div> }

      @if (r(); as r) {
        <div class="grid-kpi">
          <div class="kpi"><div class="etiqueta">Total de citas <mat-icon>event_note</mat-icon></div><div class="valor">{{ r.total }}</div><div class="nota">En el período</div></div>
          <div class="kpi"><div class="etiqueta">Atendidas <mat-icon>task_alt</mat-icon></div><div class="valor">{{ r.totales.ATENDIDA }}</div><div class="nota">{{ r.porcentajes.atendidas }} % del total</div></div>
          <div class="kpi"><div class="etiqueta">No asistieron <mat-icon>person_off</mat-icon></div><div class="valor">{{ r.totales.NO_ASISTIO }}</div><div class="nota">{{ r.porcentajes.noAsistieron }} % del total</div></div>
          <div class="kpi"><div class="etiqueta">Canceladas <mat-icon>cancel</mat-icon></div><div class="valor">{{ r.totales.CANCELADA }}</div><div class="nota">{{ r.porcentajes.canceladas }} % del total</div></div>
        </div>
        <div class="por-estado">
          @for (e of ESTADOS; track e) { <span><app-estado [cita]="e" /> {{ r.totales[e] }}</span> }
        </div>

        <section class="tarjeta tabla">
          @if (r.filas.length) {
            <div class="tabla-scroll">
              <table mat-table [dataSource]="r.filas">
                <ng-container matColumnDef="numero"><th mat-header-cell *matHeaderCellDef>N.º</th><td mat-cell *matCellDef="let c" class="mono">{{ numeroCita(c.numero) }}</td></ng-container>
                <ng-container matColumnDef="fecha"><th mat-header-cell *matHeaderCellDef>Fecha</th><td mat-cell *matCellDef="let c" class="mono">{{ fechaNumerica(c.fecha) }} {{ c.horaInicio }}</td></ng-container>
                <ng-container matColumnDef="paciente"><th mat-header-cell *matHeaderCellDef>Paciente</th><td mat-cell *matCellDef="let c"><a [routerLink]="['/medico/citas', c.id]">{{ c.paciente.nombres }} {{ c.paciente.apellidos }}</a></td></ng-container>
                <ng-container matColumnDef="tipo"><th mat-header-cell *matHeaderCellDef>Tipo</th><td mat-cell *matCellDef="let c">{{ tipoCita(c.tipoCita) }}</td></ng-container>
                <ng-container matColumnDef="estado"><th mat-header-cell *matHeaderCellDef>Estado</th><td mat-cell *matCellDef="let c"><app-estado [cita]="c.estado" /></td></ng-container>
                <ng-container matColumnDef="pago"><th mat-header-cell *matHeaderCellDef>Pago</th><td mat-cell *matCellDef="let c"><app-estado [pago]="c.estadoPago" /></td></ng-container>
                <tr mat-header-row *matHeaderRowDef="columnas"></tr>
                <tr mat-row *matRowDef="let row; columns: columnas"></tr>
              </table>
            </div>
            <mat-paginator [length]="r.paginacion.totalFilas" [pageSize]="r.paginacion.porPagina" [pageIndex]="r.paginacion.actual - 1" [hidePageSize]="true" (page)="pagina($event)" />
          } @else {
            <div class="vacio"><mat-icon>search_off</mat-icon><h3>No hay citas en este período</h3><p>Prueba con otro rango de fechas o estado.</p></div>
          }
        </section>
      }
    </div>
  `,
  styleUrl: '../reportes.scss',
})
export class ReporteCitas {
  private readonly reportes = inject(ReporteService);
  private readonly router = inject(Router);
  protected readonly ESTADOS = ESTADOS_CITA;
  protected readonly ESTADO_CITA = ESTADO_CITA;
  protected readonly TIPO_CITA = TIPO_CITA;
  protected readonly tipoCita = tipoCita;
  protected readonly numeroCita = numeroCita;
  protected readonly fechaNumerica = fechaNumerica;
  protected readonly columnas = ['numero', 'fecha', 'paciente', 'tipo', 'estado', 'pago'];
  protected readonly r = signal<Reporte | null>(null);
  protected readonly cargando = signal(false);
  protected readonly error = signal('');
  protected readonly estado = computed(() => this.r()?.filtros.estado ?? null);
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
      const { desde = '', hasta = '', estado, pagina } = this.query;
      this.r.set(await this.reportes.citas({ desde, hasta, estado, pagina: Number(pagina) || 1 }));
    } catch (e) {
      const err = leerError(e);
      this.error.set(err.errors ? Object.values(err.errors).join(' ') : err.message);
    } finally {
      this.cargando.set(false);
    }
  }

  ir(cambios: Record<string, string | number | null>) {
    void this.router.navigate([], { queryParams: cambios, queryParamsHandling: 'merge' });
  }
  filtrar(rango: Rango) {
    this.ir({ ...rango, pagina: null });
  }
  pagina(e: PageEvent) {
    this.ir({ pagina: e.pageIndex + 1 });
  }
  async exportar() {
    const f = this.r()!.filtros;
    await this.reportes.exportarCitas(f).catch((e) => this.error.set(leerError(e).message));
  }
}
