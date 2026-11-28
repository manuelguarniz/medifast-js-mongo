import { Component, computed, DestroyRef, inject, input, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { ReservaService } from '../../../appointments/application/reserva.service';
import { PagoService } from '../../application/pago.service';
import { validarComprobante, validarNroOperacion } from '../../domain/validation/comprobante';
import { Cita } from '../../../appointments/domain/model/cita';
import { fechaLarga } from '../../../shared/domain/model/fechas';
import { leerError } from '../../../shared/infrastructure/http/http';
import { numeroCita, TIPO_CITA } from '../../../appointments/domain/model/etiquetas';
import { soles } from '../../../shared/domain/model/formato';


/** P3 — Pago Yape simulado: monto, QR de ejemplo, contador de 15 min y constancia (RF03). */
@Component({
  selector: 'app-pago',
  imports: [RouterLink, FormsModule, MatButtonModule, MatIconModule, MatFormFieldModule, MatInputModule, MatProgressBarModule],
  template: `
    <div class="pagina angosta">
      <p class="eyebrow">Paso final</p>
      <h1 class="titulo">Paga con Yape</h1>
      <p class="subtitulo">Adjunta la constancia para confirmar tu cita.</p>
      @if (!cita() && !error()) { <mat-progress-bar mode="indeterminate" /> }
      @if (error() && !cita()) { <div class="alerta error"><mat-icon>error</mat-icon>{{ error() }}</div> }

      @if (cita(); as c) {
        @if (c.estado !== 'PENDIENTE_PAGO' || vencida()) {
          <div class="tarjeta vacio">
            <mat-icon>{{ vencida() || c.canceladaPor === 'SISTEMA' ? 'timer_off' : 'info' }}</mat-icon>
            <h3>{{ vencida() || c.canceladaPor === 'SISTEMA' ? 'Tu reserva venció' : 'Esta cita ya no espera un pago' }}</h3>
            <p>{{ vencida() || c.canceladaPor === 'SISTEMA' ? 'Pasaron los 15 minutos de apartado. Elige un nuevo horario.' : 'Revisa el estado en Mis citas.' }}</p>
            <div class="acciones centro">
              <a mat-flat-button routerLink="/paciente/reservar">Reservar de nuevo</a>
              <a mat-stroked-button routerLink="/paciente/citas">Mis citas</a>
            </div>
          </div>
        } @else {
          <div class="contador" [class.urgente]="restantes() < 120">
            <mat-icon>timer</mat-icon>
            <span>Tu horario está apartado. Tiempo restante: <strong class="mono">{{ reloj() }}</strong></span>
          </div>
          <div class="layout">
            <section class="tarjeta yape">
              <div class="monto"><small>Monto a pagar</small><strong>{{ soles(c.monto) }}</strong></div>
              <img src="qr-demo.svg" alt="QR de Yape de ejemplo" width="180" height="180" />
              <p>Yapea al número <strong>{{ yape() }}</strong></p>
              <p class="leyenda">Simulación — no se realizó ningún cobro.</p>
            </section>
            <section class="tarjeta">
              <h2>Cita N.º {{ numeroCita(c.numero) }}</h2>
              <div class="filas-dato">
                <div><span class="k">Médico</span><span class="v">Dr(a). {{ c.medico.nombres }} {{ c.medico.apellidos }}</span></div>
                <div><span class="k">Especialidad</span><span class="v">{{ c.medico.especialidad }}</span></div>
                <div><span class="k">Fecha</span><span class="v">{{ fechaLarga(c.fecha) }}</span></div>
                <div><span class="k">Hora</span><span class="v">{{ c.horaInicio }} – {{ c.horaFin }}</span></div>
                <div><span class="k">Tipo</span><span class="v">{{ TIPO_CITA[c.tipoCita] }}</span></div>
              </div>
              <form (ngSubmit)="enviar()">
                <label class="archivo" [class.con-error]="errores()['comprobante']">
                  <input type="file" accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf" (change)="elegir($event)" hidden />
                  <mat-icon>upload_file</mat-icon>
                  <span>{{ archivo()?.name ?? 'Adjunta tu constancia (JPG, PNG o PDF, hasta 5 MB)' }}</span>
                </label>
                @if (errores()['comprobante']) { <p class="err">{{ errores()['comprobante'] }}</p> }
                <mat-form-field appearance="outline" class="ancho-completo">
                  <mat-label>N.º de operación (opcional)</mat-label>
                  <input matInput name="nro" [(ngModel)]="nroOperacion" inputmode="numeric" maxlength="30" />
                  @if (errores()['nroOperacion']) { <mat-hint class="err">{{ errores()['nroOperacion'] }}</mat-hint> }
                </mat-form-field>
                @if (error()) { <div class="alerta error"><mat-icon>error</mat-icon>{{ error() }}</div> }
                <button mat-flat-button class="ancho-completo enviar" [disabled]="enviando()">Enviar constancia</button>
              </form>
            </section>
          </div>
        }
      }
    </div>
  `,
  styles: `
    .angosta { max-width: 960px; }
    .layout { display: grid; grid-template-columns: 320px minmax(0, 1fr); gap: 24px; }
    @media (max-width: 800px) { .layout { grid-template-columns: 1fr; } }
    .contador { display: flex; gap: 10px; align-items: center; background: var(--mf-verde-suave); color: var(--mf-verde-oscuro); border: 1px solid #a7f3d0; border-radius: 12px; padding: 12px 16px; margin-bottom: 16px; }
    .contador.urgente { background: #fef2f2; color: var(--mf-rojo); border-color: #fca5a5; }
    .contador strong { font-size: 18px; }
    .yape { text-align: center; background: linear-gradient(180deg, #742284 0, #742284 120px, #fff 120px); }
    .monto { color: #fff; display: flex; flex-direction: column; margin-bottom: 16px; }
    .monto strong { font-size: 32px; font-weight: 800; }
    .yape img { background: #fff; border-radius: 12px; padding: 8px; border: 1px solid var(--mf-borde); }
    .leyenda { color: var(--mf-ambar); font-weight: 600; font-size: 13px; }
    h2 { margin-top: 0; }
    form { margin-top: 20px; }
    .archivo { display: flex; gap: 10px; align-items: center; border: 2px dashed #cbd5e1; border-radius: 12px; padding: 18px; cursor: pointer; color: var(--mf-gris); margin-bottom: 8px; }
    .archivo:hover { border-color: var(--mf-verde); color: var(--mf-verde); }
    .archivo.con-error { border-color: #fca5a5; }
    .err { color: var(--mf-rojo); font-size: 13px; margin: 0 0 8px; }
    .enviar { height: 48px; }
    .centro { justify-content: center; }
  `,
})
export class Pago implements OnInit {
  readonly id = input.required<string>();
  private readonly reservas = inject(ReservaService);
  private readonly pagos = inject(PagoService);
  private readonly router = inject(Router);
  protected readonly TIPO_CITA = TIPO_CITA;
  protected readonly fechaLarga = fechaLarga;
  protected readonly soles = soles;
  protected readonly numeroCita = numeroCita;

  protected readonly cita = signal<Cita | null>(null);
  protected readonly yape = signal('');
  protected readonly restantes = signal(0);
  protected readonly archivo = signal<File | null>(null);
  protected readonly errores = signal<Record<string, string>>({});
  protected readonly error = signal('');
  protected readonly enviando = signal(false);
  protected nroOperacion = '';

  protected readonly vencida = computed(() => this.cita()?.estado === 'PENDIENTE_PAGO' && this.restantes() <= 0);
  protected readonly reloj = computed(() => {
    const s = Math.max(0, this.restantes());
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  });

  constructor() {
    const timer = setInterval(() => this.restantes.update((s) => (s > 0 ? s - 1 : 0)), 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  async ngOnInit() {
    try {
      const { cita, yapeNumero } = await this.reservas.cita(this.id());
      this.cita.set(cita);
      this.yape.set(yapeNumero);
      this.restantes.set(cita.segundosRestantes);
    } catch (e) {
      this.error.set(leerError(e).message);
    }
  }

  elegir(evento: Event) {
    const archivo = (evento.target as HTMLInputElement).files?.[0] ?? null;
    const errores = { ...this.errores() };
    delete errores['comprobante'];
    const error = archivo ? validarComprobante(archivo) : null;
    if (error) errores['comprobante'] = error;
    this.errores.set(errores);
    this.archivo.set(archivo);
  }

  async enviar() {
    const archivo = this.archivo();
    const errores: Record<string, string> = {};
    const errorArchivo = validarComprobante(archivo);
    if (errorArchivo) errores['comprobante'] = errorArchivo;
    const nro = this.nroOperacion.trim();
    const errorNro = validarNroOperacion(nro);
    if (errorNro) errores['nroOperacion'] = errorNro;
    this.errores.set(errores);
    if (Object.keys(errores).length) return;

    this.enviando.set(true);
    this.error.set('');
    try {
      await this.pagos.pagar(this.id(), archivo!, nro);
      await this.router.navigate(['/paciente/confirmacion', this.id()]);
    } catch (e) {
      const err = leerError(e);
      this.errores.set(err.errors ?? {});
      if (!err.errors) this.error.set(err.message);
      if (err.code === 'RESERVA_VENCIDA') this.restantes.set(0);
    } finally {
      this.enviando.set(false);
    }
  }
}
