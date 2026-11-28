import { Component, inject, input, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { firstValueFrom } from 'rxjs';
import { AgendaService } from '../../application/agenda.service';
import { PagoService } from '../../../payments/application/pago.service';
import { DetalleCita as Detalle } from '../../domain/model/cita';
import { fechaHora, fechaLarga } from '../../../shared/domain/model/fechas';
import { leerError } from '../../../shared/infrastructure/http/http';
import { numeroCita, TIPO_CITA } from '../../domain/model/etiquetas';
import { soles } from '../../../shared/domain/model/formato';
import { EstadoChip } from '../estado-chip/estado-chip';
import { MotivoData, MotivoDialog } from '../motivo-dialog/motivo-dialog';

type Accion = 'validar' | 'rechazar' | 'atendida' | 'no-asistio' | 'cancelar';

const MENSAJES: Record<Accion, string> = {
  validar: 'Pago validado.',
  rechazar: 'Pago rechazado. La cita fue cancelada.',
  atendida: 'Cita marcada como atendida.',
  'no-asistio': 'Cita marcada como no asistió.',
  cancelar: 'Cita cancelada.',
};

/** P8 — Detalle de cita: constancia y acciones Validar / Rechazar / Atendida / No asistió / Cancelar (RF08, RF12–RF14). */
@Component({
  selector: 'app-detalle-cita',
  imports: [RouterLink, MatButtonModule, MatIconModule, MatProgressBarModule, EstadoChip],
  template: `
    <div class="pagina angosta">
      <a mat-button routerLink="/medico/agenda" [queryParams]="volver"><mat-icon>arrow_back</mat-icon> Volver a la agenda</a>
      @if (cargando()) { <mat-progress-bar mode="indeterminate" /> }
      @if (error()) { <div class="alerta error"><mat-icon>error</mat-icon>{{ error() }}</div> }

      @if (cita(); as c) {
        <div class="cabecera">
          <div>
            <p class="eyebrow">Cita N.º {{ numeroCita(c.numero) }}</p>
            <h1 class="titulo">{{ c.paciente.nombres }} {{ c.paciente.apellidos }}</h1>
            <p class="subtitulo">{{ fechaLarga(c.fecha, true) }} · {{ c.horaInicio }} – {{ c.horaFin }}</p>
          </div>
          <div class="estados"><app-estado [cita]="c.estado" /><app-estado [pago]="c.estadoPago" /></div>
        </div>

        <div class="layout">
          <section class="tarjeta">
            <h2>Datos de la cita</h2>
            <div class="filas-dato">
              <div><span class="k">Documento</span><span class="v">{{ c.paciente.tipoDocumento }} {{ c.paciente.numeroDocumento }}</span></div>
              <div><span class="k">Celular</span><span class="v">{{ c.contacto.celular ?? '—' }}</span></div>
              <div><span class="k">Correo</span><span class="v">{{ c.contacto.correo ?? '—' }}</span></div>
              <div><span class="k">Tipo</span><span class="v">{{ TIPO_CITA[c.tipoCita] }}</span></div>
              <div><span class="k">Monto</span><span class="v">{{ soles(c.monto) }}</span></div>
              @if (c.estado === 'CANCELADA') {
                <div><span class="k">Cancelada por</span><span class="v">{{ c.canceladaPor === 'SISTEMA' ? 'Sistema' : 'Médico' }}</span></div>
                <div><span class="k">Observación</span><span class="v">{{ c.observacion }}</span></div>
              }
            </div>
          </section>
          <section class="tarjeta">
            <h2>Pago</h2>
            @if (c.pago; as p) {
              <div class="filas-dato">
                <div><span class="k">Método</span><span class="v">Yape (simulado)</span></div>
                <div><span class="k">N.º de operación</span><span class="v">{{ p.nroOperacion ?? '—' }}</span></div>
                <div><span class="k">Enviado</span><span class="v">{{ fechaHora(p.fechaPago) }}</span></div>
                <div><span class="k">Validado</span><span class="v">{{ fechaHora(p.validadoEn) }}</span></div>
              </div>
              <button mat-stroked-button class="constancia" (click)="constancia()"><mat-icon>receipt_long</mat-icon> Ver constancia</button>
            } @else {
              <p class="gris">{{ c.estado === 'PENDIENTE_PAGO' ? 'El paciente aún no adjunta la constancia.' : 'Sin pago registrado.' }}</p>
            }
          </section>
        </div>

        @if (hayAcciones()) {
          <section class="tarjeta">
            <h2>Acciones</h2>
            @if (c.estado === 'PROGRAMADA' && !c.iniciada) { <p class="gris">Podrás marcar la asistencia cuando llegue la hora de inicio.</p> }
            @if (c.estado === 'PROGRAMADA' && c.iniciada && c.estadoPago !== 'VALIDADO') { <div class="alerta aviso"><mat-icon>warning</mat-icon>Valida el pago antes de marcar la cita como atendida.</div> }
            <div class="acciones">
              @if (c.acciones.validar) { <button mat-flat-button [disabled]="enviando()" (click)="ejecutar('validar')"><mat-icon>verified</mat-icon> Validar pago</button> }
              @if (c.acciones.rechazar) { <button mat-stroked-button class="rojo" [disabled]="enviando()" (click)="conMotivo('rechazar')"><mat-icon>block</mat-icon> Rechazar pago</button> }
              @if (c.acciones.atendida) { <button mat-flat-button [disabled]="enviando()" (click)="ejecutar('atendida')"><mat-icon>task_alt</mat-icon> Atendida</button> }
              @if (c.acciones.noAsistio) { <button mat-stroked-button [disabled]="enviando()" (click)="ejecutar('no-asistio')"><mat-icon>person_off</mat-icon> No asistió</button> }
              @if (c.acciones.cancelar) { <button mat-button class="rojo" [disabled]="enviando()" (click)="conMotivo('cancelar')"><mat-icon>cancel</mat-icon> Cancelar cita</button> }
            </div>
          </section>
        }
      }
    </div>
  `,
  styles: `
    .angosta { max-width: 1000px; }
    .cabecera { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; flex-wrap: wrap; margin-top: 12px; }
    .estados { display: flex; gap: 6px; }
    .layout { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 16px; }
    @media (max-width: 800px) { .layout { grid-template-columns: 1fr; } }
    h2 { margin-top: 0; font-size: 18px; }
    .gris { color: var(--mf-gris); }
    .constancia { margin-top: 12px; }
    .rojo { color: var(--mf-rojo); }
  `,
})
export class DetalleCita implements OnInit {
  readonly id = input.required<string>();
  private readonly agenda = inject(AgendaService);
  private readonly pagos = inject(PagoService);
  private readonly dialog = inject(MatDialog);
  private readonly snack = inject(MatSnackBar);
  protected readonly volver = inject(ActivatedRoute).snapshot.queryParams;
  protected readonly TIPO_CITA = TIPO_CITA;
  protected readonly fechaLarga = fechaLarga;
  protected readonly fechaHora = fechaHora;
  protected readonly soles = soles;
  protected readonly numeroCita = numeroCita;
  protected readonly cita = signal<Detalle | null>(null);
  protected readonly cargando = signal(false);
  protected readonly enviando = signal(false);
  protected readonly error = signal('');

  protected hayAcciones() {
    const c = this.cita();
    return !!c && (c.estado === 'PENDIENTE_PAGO' || c.estado === 'PROGRAMADA');
  }

  ngOnInit() {
    void this.cargar();
  }

  private async cargar() {
    this.cargando.set(true);
    try {
      this.cita.set(await this.agenda.detalle(this.id()));
      this.error.set('');
    } catch (e) {
      this.error.set(leerError(e).message);
    } finally {
      this.cargando.set(false);
    }
  }

  async ejecutar(accion: Accion, observacion?: string) {
    this.enviando.set(true);
    try {
      await this.agenda.ejecutar(this.id(), accion, observacion);
      this.snack.open(MENSAJES[accion], 'Cerrar', { duration: 4000 });
    } catch (e) {
      this.snack.open(leerError(e).message, 'Cerrar', { duration: 6000 });
    } finally {
      this.enviando.set(false);
      await this.cargar();
    }
  }

  async conMotivo(accion: 'rechazar' | 'cancelar') {
    const data: MotivoData =
      accion === 'rechazar'
        ? { titulo: 'Rechazar pago', descripcion: 'La cita se cancelará y el horario quedará libre. El paciente verá el motivo.', boton: 'Rechazar pago' }
        : { titulo: 'Cancelar cita', descripcion: 'El horario quedará libre. El paciente verá el motivo.', boton: 'Cancelar cita' };
    const motivo = await firstValueFrom(this.dialog.open(MotivoDialog, { data, width: '480px' }).afterClosed());
    if (motivo) await this.ejecutar(accion, motivo);
  }

  async constancia() {
    await this.pagos.verConstancia(this.id()).catch((e) => this.snack.open(leerError(e).message, 'Cerrar', { duration: 5000 }));
  }
}
