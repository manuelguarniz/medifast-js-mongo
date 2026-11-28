import { Component, inject, OnInit, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ReservaService } from '../../application/reserva.service';
import { PagoService } from '../../../payments/application/pago.service';
import { Cita } from '../../domain/model/cita';
import { Paginacion } from '../../../shared/domain/model/paginacion';
import { fechaLarga } from '../../../shared/domain/model/fechas';
import { leerError } from '../../../shared/infrastructure/http/http';
import { numeroCita, TIPO_CITA, tipoCita } from '../../domain/model/etiquetas';
import { soles } from '../../../shared/domain/model/formato';
import { EstadoChip } from '../estado-chip/estado-chip';

/** P5 — Mis citas: próxima + historial (RF10, RF15, RF03, RF12). */
@Component({
  selector: 'app-mis-citas',
  imports: [NgTemplateOutlet, RouterLink, MatButtonModule, MatIconModule, MatTabsModule, MatPaginatorModule, MatProgressBarModule, EstadoChip],
  template: `
    <div class="pagina">
      <p class="eyebrow">Paciente</p>
      <h1 class="titulo">Mis citas</h1>
      <p class="subtitulo">Tu próxima cita y tu historial, de la más reciente a la más antigua.</p>
      @if (cargando()) { <mat-progress-bar mode="indeterminate" /> }

      <mat-tab-group [selectedIndex]="pestana()" (selectedIndexChange)="pestana.set($event)" animationDuration="0">
        <mat-tab label="Próxima">
          <div class="contenido">
            @if (proxima(); as c) {
              <ng-container [ngTemplateOutlet]="tarjeta" [ngTemplateOutletContext]="{ $implicit: c, destacada: true }" />
            } @else if (!cargando()) {
              <div class="tarjeta vacio">
                <mat-icon>event</mat-icon>
                <h3>No tienes una cita próxima</h3>
                <p>Elige la especialidad y el médico, y reserva en pocos pasos.</p>
                <a mat-flat-button routerLink="/paciente/reservar">Reservar cita</a>
              </div>
            }
          </div>
        </mat-tab>
        <mat-tab [label]="'Historial (' + (paginacion()?.totalFilas ?? 0) + ')'">
          <div class="contenido">
            @for (c of historial(); track c.id) {
              <ng-container [ngTemplateOutlet]="tarjeta" [ngTemplateOutletContext]="{ $implicit: c }" />
            } @empty {
              @if (!cargando()) { <div class="tarjeta vacio"><mat-icon>history</mat-icon><h3>Aún no tienes historial</h3></div> }
            }
            @if ((paginacion()?.totalPaginas ?? 1) > 1) {
              <mat-paginator [length]="paginacion()!.totalFilas" [pageSize]="paginacion()!.porPagina" [pageIndex]="paginacion()!.actual - 1"
                             [hidePageSize]="true" (page)="cambiarPagina($event)" />
            }
          </div>
        </mat-tab>
      </mat-tab-group>
    </div>

    <ng-template #tarjeta let-c let-destacada="destacada">
      <article class="tarjeta cita" [class.destacada]="destacada">
        <div class="fecha">
          <strong>{{ c.fecha.slice(8) }}</strong>
          <small>{{ mes(c.fecha) }}</small>
        </div>
        <div class="info">
          <div class="cabecera">
            <h3>{{ fechaLarga(c.fecha) }} · {{ c.horaInicio }}–{{ c.horaFin }}</h3>
            <app-estado [cita]="c.estado" [vencida]="c.vencida" />
          </div>
          <p class="medico"><mat-icon>stethoscope</mat-icon> {{ c.medico.especialidad }} · Dr(a). {{ c.medico.nombres }} {{ c.medico.apellidos }}</p>
          <p class="meta">N.º {{ numeroCita(c.numero) }} · {{ tipoCita(c.tipoCita) }} · {{ soles(c.monto) }} · Pago: <app-estado [pago]="c.estadoPago" /></p>
          @if (c.estado === 'CANCELADA' && c.observacion) {
            <p class="obs"><mat-icon>info</mat-icon> {{ c.observacion }}</p>
          }
          @if (!c.vencida) {
            <div class="acciones">
              @if (c.estado === 'PENDIENTE_PAGO') {
                <a mat-flat-button [routerLink]="['/paciente/pago', c.id]">Continuar pago</a>
              }
              @if (c.estado === 'PROGRAMADA' || c.estado === 'ATENDIDA') {
                <a mat-stroked-button [routerLink]="['/paciente/confirmacion', c.id]">Ver detalle</a>
                <button mat-stroked-button (click)="pdf(c)"><mat-icon>picture_as_pdf</mat-icon> Descargar PDF</button>
              }
              @if (c.tieneConstancia) {
                <button mat-button (click)="constancia(c)"><mat-icon>receipt_long</mat-icon> Ver constancia</button>
              }
            </div>
          }
        </div>
      </article>
    </ng-template>
  `,
  styles: `
    .contenido { padding: 16px 0; display: grid; gap: 12px; }
    .cita { display: flex; gap: 18px; align-items: flex-start; }
    .cita.destacada { border-color: var(--mf-verde); box-shadow: 0 0 0 3px var(--mf-verde-suave); }
    .fecha { flex: none; width: 64px; text-align: center; border-radius: 12px; background: var(--mf-verde-suave); color: var(--mf-verde); padding: 8px 0; display: flex; flex-direction: column; }
    .fecha strong { font-size: 24px; }
    .fecha small { text-transform: uppercase; font-weight: 600; font-size: 11px; }
    .info { flex: 1; min-width: 0; }
    .cabecera { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; justify-content: space-between; }
    h3 { margin: 0; font-size: 17px; }
    .medico { display: flex; align-items: center; gap: 6px; margin: 6px 0 0; font-weight: 600; color: var(--mf-verde); }
    .medico mat-icon { font-size: 18px; width: 18px; height: 18px; }
    .meta { color: var(--mf-gris); margin: 6px 0 10px; display: flex; flex-wrap: wrap; align-items: center; gap: 4px; }
    .obs { display: flex; gap: 6px; align-items: center; color: var(--mf-rojo); background: #fef2f2; padding: 8px 12px; border-radius: 10px; margin: 0 0 10px; }
    .obs mat-icon { font-size: 18px; width: 18px; height: 18px; }
    @media (max-width: 600px) { .fecha { display: none; } }
  `,
})
export class MisCitas implements OnInit {
  private readonly reservas = inject(ReservaService);
  private readonly pagos = inject(PagoService);
  private readonly snack = inject(MatSnackBar);
  protected readonly TIPO_CITA = TIPO_CITA;
  protected readonly tipoCita = tipoCita;
  protected readonly fechaLarga = fechaLarga;
  protected readonly soles = soles;
  protected readonly numeroCita = numeroCita;
  protected readonly proxima = signal<Cita | null>(null);
  protected readonly historial = signal<Cita[]>([]);
  protected readonly paginacion = signal<Paginacion | null>(null);
  protected readonly pestana = signal(0);
  protected readonly cargando = signal(false);

  ngOnInit() {
    void this.cargar(1, true);
  }

  protected mes(fecha: string) {
    return new Intl.DateTimeFormat('es-PE', { timeZone: 'UTC', month: 'short' }).format(new Date(`${fecha}T12:00:00Z`)).replace('.', '');
  }

  async cargar(pagina: number, inicial = false) {
    this.cargando.set(true);
    try {
      const r = await this.reservas.misCitas(pagina);
      this.proxima.set(r.proxima);
      this.historial.set(r.historial);
      this.paginacion.set(r.paginacion);
      if (inicial && !r.proxima && r.historial.length) this.pestana.set(1);
    } catch (e) {
      this.snack.open(leerError(e).message, 'Cerrar', { duration: 5000 });
    } finally {
      this.cargando.set(false);
    }
  }

  cambiarPagina(e: PageEvent) {
    void this.cargar(e.pageIndex + 1);
  }

  async pdf(c: Cita) {
    await this.reservas.descargarConfirmacion(c.id).catch((e) => this.snack.open(leerError(e).message, 'Cerrar', { duration: 5000 }));
  }

  async constancia(c: Cita) {
    await this.pagos.verConstancia(c.id).catch((e) => this.snack.open(leerError(e).message, 'Cerrar', { duration: 5000 }));
  }
}
