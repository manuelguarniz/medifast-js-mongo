import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { ApiService } from '../../core/api.service';
import { Disponibilidad } from '../../core/models';
import { diaSemana, fechaCorta, fechaLarga, iniciales, leerError, soles, sumarDias, TIPO_CITA } from '../../core/formato';
import { EstadoChip } from '../../shared/estado-chip';

const DIAS = ['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM'];

/** P2 — Reservar cita (RF01, RF05). */
@Component({
  selector: 'app-reservar',
  imports: [RouterLink, MatButtonModule, MatIconModule, MatProgressBarModule, EstadoChip],
  template: `
    <div class="pagina">
      <p class="eyebrow">Nueva reserva</p>
      <h1 class="titulo">Reserva tu cita</h1>
      <p class="subtitulo">Elige el día y la hora de tu cita{{ d() ? ' con el Dr. ' + d()!.medico.nombres + ' ' + d()!.medico.apellidos : '' }}.</p>
      @if (cargando()) { <mat-progress-bar mode="indeterminate" /> }

      @if (d(); as d) {
        @if (d.citaActiva; as activa) {
          <div class="alerta aviso">
            <mat-icon>event_busy</mat-icon>
            <div>
              <strong>Ya tienes una cita activa.</strong> Solo puedes tener una a la vez.<br />
              {{ fechaLarga(activa.fecha) }} · {{ activa.horaInicio }}–{{ activa.horaFin }} · {{ TIPO_CITA[activa.tipoCita] }}
              <app-estado [cita]="activa.estado" [vencida]="activa.vencida" />
              <div class="acciones mt">
                @if (activa.estado === 'PENDIENTE_PAGO' && !activa.vencida) {
                  <a mat-flat-button [routerLink]="['/paciente/pago', activa.id]">Continuar pago</a>
                }
                <a mat-stroked-button routerLink="/paciente/citas">Ver mis citas</a>
              </div>
            </div>
          </div>
        }

        <div class="layout">
          <section class="tarjeta pasos">
            <div class="paso">
              <span class="num">1</span>
              <div><h2>Tipo de cita</h2><p>Lo detectamos según tus citas anteriores.</p></div>
            </div>
            <div class="tipo">
              <span class="icono"><mat-icon>{{ d.tipoCita === 'NUEVO' ? 'ecg_heart' : 'stethoscope' }}</mat-icon></span>
              <div class="tipo-texto">
                <strong>{{ d.tipoCita === 'NUEVO' ? 'Paciente nuevo' : 'Paciente de control' }}</strong>
                <span>{{ d.tipoCita === 'NUEVO' ? 'Primera consulta' : 'Consulta de control' }} · {{ d.duracionMin }} minutos</span>
              </div>
              <div class="tarifa"><small>TARIFA</small><strong>{{ soles(d.precio) }}</strong></div>
            </div>

            <div class="paso">
              <span class="num">2</span>
              <div><h2>Elige una fecha</h2><p>Puedes reservar desde mañana hasta dentro de 30 días.</p></div>
            </div>
            <div class="semana-nav">
              <button mat-icon-button (click)="moverSemana(-7)" [disabled]="lunes() <= d.fechaMin" aria-label="Semana anterior"><mat-icon>chevron_left</mat-icon></button>
              <strong>{{ mes() }}</strong>
              <button mat-icon-button (click)="moverSemana(7)" [disabled]="sumarDias(lunes(), 7) > d.fechaMax" aria-label="Semana siguiente"><mat-icon>chevron_right</mat-icon></button>
            </div>
            <div class="dias">
              @for (dia of dias(); track dia.fecha) {
                <button type="button" class="dia" [class.sel]="dia.fecha === d.fecha" [disabled]="!dia.habil" (click)="elegirFecha(dia.fecha)">
                  <small>{{ dia.nombre }}</small>
                  <strong>{{ dia.numero }}</strong>
                  <small class="nota">{{ dia.nota }}</small>
                </button>
              }
            </div>

            @if (error()) { <div class="alerta error" role="alert"><mat-icon>error</mat-icon>{{ error() }}</div> }

            <div class="paso">
              <span class="num">3</span>
              <div><h2>Elige un horario</h2><p>{{ fechaLarga(d.fecha) }} · tu cita dura {{ d.duracionMin }} min ({{ d.cantidadBloques }} {{ d.cantidadBloques === 1 ? 'bloque' : 'bloques continuos' }}).</p></div>
            </div>
            @if (d.bloques.length) {
              <div class="bloques">
                @for (b of d.bloques; track b.horaInicio) {
                  <button type="button" class="bloque" [class.sel]="seleccionados().has(b.horaInicio)" [class.ocupado]="!b.libre"
                          [disabled]="!esInicio(b.horaInicio) || !!d.citaActiva" (click)="hora.set(b.horaInicio)">
                    <span>{{ b.horaInicio }}</span>
                    @if (b.ocupado) { <small>Ocupado</small> } @else if (b.bloqueado) { <small>No disponible</small> }
                  </button>
                }
              </div>
              <div class="leyenda"><span class="l libre"></span> Disponible <span class="l sel"></span> Seleccionado <span class="l ocupado"></span> Ocupado</div>
              @if (!d.inicios.length) { <div class="alerta info"><mat-icon>info</mat-icon>No quedan horarios libres este día. Elige otra fecha.</div> }
            } @else {
              <div class="alerta info"><mat-icon>info</mat-icon>El consultorio no atiende este día.</div>
            }
          </section>

          <aside class="tarjeta resumen">
            <p class="eyebrow gris">Resumen de tu cita</p>
            <div class="medico">
              <span class="avatar">{{ iniciales(d.medico.nombres, d.medico.apellidos) }}</span>
              <div><strong>Dr. {{ d.medico.nombres }} {{ d.medico.apellidos }}</strong><small>{{ d.medico.especialidad }}</small></div>
            </div>
            <div class="filas-dato">
              <div><span class="k">Fecha</span><span class="v">{{ fechaLarga(d.fecha) }}</span></div>
              <div><span class="k">Hora</span><span class="v">{{ rango() ?? '—' }}</span></div>
              <div><span class="k">Tipo</span><span class="v">{{ d.tipoCita === 'NUEVO' ? 'Nuevo' : 'Control' }} · {{ d.duracionMin }} min</span></div>
              <div><span class="k">Monto</span><span class="v monto">{{ soles(d.precio) }}</span></div>
            </div>
            <div class="alerta info"><mat-icon>hourglass_top</mat-icon><span>Al continuar, tu horario queda apartado por <strong>15 minutos</strong> para que completes el pago.</span></div>
            <button mat-flat-button class="continuar" [disabled]="!hora() || enviando() || !!d.citaActiva" (click)="reservar()">
              Continuar al pago <mat-icon iconPositionEnd>arrow_forward</mat-icon>
            </button>
          </aside>
        </div>
      }
    </div>
  `,
  styles: `
    .mt { margin-top: 10px; }
    .layout { display: grid; grid-template-columns: minmax(0, 1fr) 360px; gap: 24px; align-items: start; }
    @media (max-width: 960px) { .layout { grid-template-columns: 1fr; } }
    .paso { display: flex; gap: 14px; margin: 8px 0 16px; }
    .paso:not(:first-child) { margin-top: 32px; }
    .num { flex: none; display: grid; place-items: center; width: 32px; height: 32px; border-radius: 50%; background: var(--mf-verde-claro); color: var(--mf-verde); font-weight: 700; }
    .paso h2 { margin: 2px 0; font-size: 20px; }
    .paso p { margin: 0; color: var(--mf-gris); }
    .tipo { display: flex; align-items: center; gap: 16px; border: 1px solid var(--mf-borde); background: var(--mf-fondo); border-radius: 12px; padding: 16px; }
    .tipo .icono { display: grid; place-items: center; width: 48px; height: 48px; border-radius: 10px; background: var(--mf-verde-claro); color: var(--mf-verde); }
    .tipo-texto { flex: 1; display: flex; flex-direction: column; }
    .tipo-texto strong { font-size: 18px; }
    .tipo-texto span { color: var(--mf-gris); }
    .tarifa { text-align: right; display: flex; flex-direction: column; }
    .tarifa small { color: var(--mf-gris); font-weight: 600; font-size: 11px; }
    .tarifa strong { color: var(--mf-verde); font-size: 22px; }
    .semana-nav { display: flex; justify-content: space-between; align-items: center; border: 1px solid var(--mf-borde); border-radius: 12px; padding: 4px 8px; margin-bottom: 12px; }
    .dias { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 8px; }
    .dia { display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 10px 4px; border-radius: 12px; border: 1px solid var(--mf-borde); background: #fff; cursor: pointer; font: inherit; color: var(--mf-texto); }
    .dia strong { font-size: 20px; }
    .dia small { font-size: 11px; color: var(--mf-gris); font-weight: 600; }
    .dia .nota { font-weight: 400; min-height: 14px; }
    .dia:disabled { background: var(--mf-fondo); color: #94a3b8; cursor: default; }
    .dia.sel { background: var(--mf-verde); border-color: var(--mf-verde); color: #fff; }
    .dia.sel small { color: #d1fae5; }
    .bloques { display: grid; grid-template-columns: repeat(auto-fill, minmax(86px, 1fr)); gap: 8px; }
    .bloque { display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 52px; border-radius: 10px; border: 1px solid #cbd5e1; background: #fff; font: inherit; font-weight: 600; cursor: pointer; color: var(--mf-texto); }
    .bloque small { font-size: 10px; font-weight: 500; }
    .bloque:disabled { background: var(--mf-fondo); border-color: var(--mf-borde); color: #94a3b8; cursor: default; }
    .bloque.ocupado span { text-decoration: line-through; }
    .bloque.sel { background: var(--mf-verde); border-color: var(--mf-verde); color: #fff; }
    .leyenda { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: 14px; color: var(--mf-gris); font-size: 13px; }
    .l { width: 14px; height: 14px; border-radius: 4px; border: 1px solid #cbd5e1; display: inline-block; margin-left: 8px; }
    .l.sel { background: var(--mf-verde); border-color: var(--mf-verde); }
    .l.ocupado { background: var(--mf-fondo); }
    .resumen { position: sticky; top: 96px; }
    .gris { color: var(--mf-gris); }
    .medico { display: flex; gap: 12px; align-items: center; border: 1px solid var(--mf-borde); border-radius: 12px; padding: 12px; margin: 12px 0; }
    .medico div { display: flex; flex-direction: column; }
    .medico small { color: var(--mf-gris); }
    .avatar { display: grid; place-items: center; width: 44px; height: 44px; border-radius: 50%; background: var(--mf-verde-claro); color: var(--mf-verde); font-weight: 800; }
    .monto { color: var(--mf-verde); font-size: 20px; }
    .continuar { width: 100%; height: 48px; margin-top: 8px; }
    @media (max-width: 600px) { .dias { gap: 4px; } .dia strong { font-size: 16px; } .dia .nota { display: none; } }
  `,
})
export class Reservar implements OnInit {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  protected readonly TIPO_CITA = TIPO_CITA;
  protected readonly fechaLarga = fechaLarga;
  protected readonly soles = soles;
  protected readonly iniciales = iniciales;
  protected readonly sumarDias = sumarDias;

  protected readonly d = signal<Disponibilidad | null>(null);
  protected readonly cargando = signal(false);
  protected readonly enviando = signal(false);
  protected readonly error = signal('');
  protected readonly hora = signal<string | null>(null);

  protected readonly lunes = computed(() => {
    const f = this.d()?.fecha;
    return f ? sumarDias(f, 1 - diaSemana(f)) : '';
  });
  protected readonly mes = computed(() =>
    this.lunes()
      ? new Intl.DateTimeFormat('es-PE', { timeZone: 'UTC', month: 'long', year: 'numeric' })
          .format(new Date(`${this.d()!.fecha}T12:00:00Z`))
          .replace(/^./, (c) => c.toUpperCase())
      : '',
  );
  protected readonly dias = computed(() => {
    const d = this.d();
    if (!d) return [];
    return DIAS.map((nombre, i) => {
      const fecha = sumarDias(this.lunes(), i);
      const atiende = d.diasAtencion.includes(i + 1) && !d.fechasBloqueadas.includes(fecha);
      const enRango = fecha >= d.fechaMin && fecha <= d.fechaMax;
      return {
        fecha,
        nombre,
        numero: Number(fecha.slice(8)),
        habil: atiende && enRango,
        nota: fecha < d.fechaMin ? (fecha === sumarDias(d.fechaMin, -1) ? 'Hoy' : '') : !atiende ? 'Cerrado' : '',
      };
    });
  });
  protected readonly inicioSel = computed(() => this.d()?.inicios.find((i) => i.horaInicio === this.hora()) ?? null);
  protected readonly rango = computed(() => (this.inicioSel() ? `${this.inicioSel()!.horaInicio} – ${this.inicioSel()!.horaFin}` : null));
  /** Bloques que ocupa el inicio elegido (1 o 2). */
  protected readonly seleccionados = computed(() => {
    const d = this.d();
    const i = d?.bloques.findIndex((b) => b.horaInicio === this.hora()) ?? -1;
    return new Set(i < 0 || !d ? [] : d.bloques.slice(i, i + d.cantidadBloques).map((b) => b.horaInicio));
  });

  ngOnInit() {
    void this.cargar();
  }

  protected esInicio(hora: string) {
    return !!this.d()?.inicios.some((i) => i.horaInicio === hora);
  }

  async cargar(fecha?: string) {
    this.cargando.set(true);
    try {
      this.d.set(await this.api.disponibilidad(fecha));
      if (!this.esInicio(this.hora() ?? '')) this.hora.set(null);
    } catch (e) {
      this.error.set(leerError(e).message);
    } finally {
      this.cargando.set(false);
    }
  }

  elegirFecha(fecha: string) {
    this.error.set('');
    this.hora.set(null);
    void this.cargar(fecha);
  }

  moverSemana(dias: number) {
    const d = this.d()!;
    let destino = sumarDias(this.lunes(), dias);
    if (destino < d.fechaMin) destino = d.fechaMin;
    // primer día hábil de esa semana dentro del rango
    for (let i = 0; i < 7; i++) {
      const f = sumarDias(destino, i);
      if (f > d.fechaMax) break;
      if (d.diasAtencion.includes(diaSemana(f)) && !d.fechasBloqueadas.includes(f)) {
        destino = f;
        break;
      }
    }
    this.elegirFecha(destino);
  }

  async reservar() {
    const d = this.d();
    const hora = this.hora();
    if (!d || !hora) return;
    this.enviando.set(true);
    this.error.set('');
    try {
      const cita = await this.api.reservar(d.fecha, hora);
      await this.router.navigate(['/paciente/pago', cita.id]);
    } catch (e) {
      const err = leerError(e);
      this.error.set(err.message);
      this.hora.set(null);
      await this.cargar(d.fecha);
    } finally {
      this.enviando.set(false);
    }
  }

  protected readonly fechaCorta = fechaCorta;
}
