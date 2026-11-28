import { Component, inject, input, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { ReservaService } from '../../application/reserva.service';
import { Cita } from '../../domain/model/cita';
import { fechaLarga } from '../../../shared/domain/model/fechas';
import { leerError } from '../../../shared/infrastructure/http/http';
import { numeroCita, TIPO_CITA } from '../../domain/model/etiquetas';
import { soles } from '../../../shared/domain/model/formato';
import { EstadoChip } from '../estado-chip/estado-chip';

/** P4 — Confirmación en pantalla y descarga en PDF (RF15). */
@Component({
  selector: 'app-confirmacion',
  imports: [RouterLink, MatButtonModule, MatIconModule, MatProgressBarModule, EstadoChip],
  template: `
    <div class="pagina angosta">
      @if (!cita() && !error()) { <mat-progress-bar mode="indeterminate" /> }
      @if (error()) { <div class="alerta error"><mat-icon>error</mat-icon>{{ error() }}</div> }
      @if (cita(); as c) {
        <section class="tarjeta">
          <div class="ok"><mat-icon>check_circle</mat-icon></div>
          <h1 class="titulo centro">¡Tu cita está reservada!</h1>
          <p class="subtitulo centro">Recibimos tu constancia. El médico validará el pago antes de tu cita.</p>
          <div class="filas-dato">
            <div><span class="k">N.º de cita</span><span class="v mono">{{ numeroCita(c.numero) }}</span></div>
            <div><span class="k">Médico</span><span class="v">Dr(a). {{ c.medico.nombres }} {{ c.medico.apellidos }}</span></div>
            <div><span class="k">Especialidad</span><span class="v">{{ c.medico.especialidad }}</span></div>
            <div><span class="k">Fecha</span><span class="v">{{ fechaLarga(c.fecha, true) }}</span></div>
            <div><span class="k">Hora</span><span class="v">{{ c.horaInicio }} – {{ c.horaFin }}</span></div>
            <div><span class="k">Tipo</span><span class="v">{{ TIPO_CITA[c.tipoCita] }}</span></div>
            <div><span class="k">Monto</span><span class="v">{{ soles(c.monto) }}</span></div>
            <div><span class="k">Estado de la cita</span><span class="v"><app-estado [cita]="c.estado" /></span></div>
            <div><span class="k">Estado del pago</span><span class="v"><app-estado [pago]="c.estadoPago" /></span></div>
          </div>
          <div class="alerta info"><mat-icon>schedule</mat-icon>Te recomendamos llegar entre 15 y 30 minutos antes de tu cita.</div>
          <div class="acciones centro">
            @if (c.estado === 'PROGRAMADA' || c.estado === 'ATENDIDA') {
              <button mat-flat-button (click)="pdf()"><mat-icon>picture_as_pdf</mat-icon> Descargar PDF</button>
            }
            <a mat-stroked-button routerLink="/paciente/citas">Ir a Mis citas</a>
          </div>
        </section>
      }
    </div>
  `,
  styles: `
    .angosta { max-width: 640px; }
    .ok { text-align: center; color: var(--mf-verde); }
    .ok mat-icon { font-size: 56px; width: 56px; height: 56px; }
    .centro { text-align: center; justify-content: center; }
  `,
})
export class Confirmacion implements OnInit {
  readonly id = input.required<string>();
  private readonly reservas = inject(ReservaService);
  protected readonly TIPO_CITA = TIPO_CITA;
  protected readonly fechaLarga = fechaLarga;
  protected readonly soles = soles;
  protected readonly numeroCita = numeroCita;
  protected readonly cita = signal<Cita | null>(null);
  protected readonly error = signal('');

  async ngOnInit() {
    try {
      this.cita.set((await this.reservas.cita(this.id())).cita);
    } catch (e) {
      this.error.set(leerError(e).message);
    }
  }

  async pdf() {
    try {
      await this.reservas.descargarConfirmacion(this.id());
    } catch (e) {
      this.error.set(leerError(e).message);
    }
  }
}
