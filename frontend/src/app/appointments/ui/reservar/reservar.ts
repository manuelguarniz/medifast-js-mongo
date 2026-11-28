import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { ReservaService } from '../../application/reserva.service';
import { CatalogoService } from '../../../catalogs/application/catalogo.service';
import { Cita, Disponibilidad } from '../../domain/model/cita';
import { Especialidad, MedicoResumen } from '../../../catalogs/domain/model/catalogo';
import { diaSemana, fechaLarga, sumarDias } from '../../../shared/domain/model/fechas';
import { iconoEspecialidad } from '../../../catalogs/ui/icono-especialidad';
import { iniciales, soles } from '../../../shared/domain/model/formato';
import { leerError } from '../../../shared/infrastructure/http/http';
import { resumenHorario } from '../../../catalogs/domain/model/horario';
import { TIPO_CITA } from '../../domain/model/etiquetas';
import { EstadoChip } from '../estado-chip/estado-chip';

const DIAS = ['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM'];

/**
 * P2 — Reservar cita (RF01, RF05): especialidad → médico → tipo de cita, fecha y horario. La selección vive en la
 * URL (?especialidad=&medico=&fecha=) para poder recargar o volver atrás sin perderla.
 */
@Component({
  selector: 'app-reservar',
  imports: [RouterLink, MatButtonModule, MatIconModule, MatProgressBarModule, EstadoChip],
  template: `
    <div class="pagina">
      <p class="eyebrow">Nueva reserva</p>
      <h1 class="titulo">Reserva tu cita</h1>
      <p class="subtitulo">Elige la especialidad, el médico y luego el día y la hora de tu cita.</p>
      @if (cargando()) { <mat-progress-bar mode="indeterminate" /> }

      @if (citaActiva(); as activa) {
        <div class="alerta aviso">
          <mat-icon>event_busy</mat-icon>
          <div>
            <strong>Ya tienes una cita activa.</strong> Solo puedes tener una a la vez.<br />
            {{ activa.medico.especialidad }} · Dr(a). {{ activa.medico.nombres }} {{ activa.medico.apellidos }} ·
            {{ fechaLarga(activa.fecha) }} · {{ activa.horaInicio }}–{{ activa.horaFin }}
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
      @if (error()) { <div class="alerta error" role="alert"><mat-icon>error</mat-icon>{{ error() }}</div> }

      <div class="layout">
        <section class="tarjeta pasos">
          <!-- 1. Especialidad -->
          <div class="paso">
            <span class="num">1</span>
            <div class="paso-texto"><h2>Especialidad</h2><p>¿Qué tipo de atención necesitas?</p></div>
            @if (especialidad()) { <button mat-button (click)="ir({ especialidad: null, medico: null, fecha: null })">Cambiar</button> }
          </div>
          @if (!especialidad()) {
            <div class="opciones">
              @for (e of especialidades(); track e.nombre) {
                <button type="button" class="opcion" (click)="ir({ especialidad: e.nombre, medico: null, fecha: null })">
                  <span class="icono"><mat-icon>{{ iconoEspecialidad(e.nombre) }}</mat-icon></span>
                  <span class="opcion-texto"><strong>{{ e.nombre }}</strong><small>{{ e.medicos }} {{ e.medicos === 1 ? 'médico' : 'médicos' }}</small></span>
                  <mat-icon class="flecha">chevron_right</mat-icon>
                </button>
              }
            </div>
          } @else {
            <div class="elegido">
              <span class="icono"><mat-icon>{{ iconoEspecialidad(especialidad()!) }}</mat-icon></span>
              <strong>{{ especialidad() }}</strong>
            </div>
          }

          <!-- 2. Médico -->
          @if (especialidad()) {
            <div class="paso">
              <span class="num">2</span>
              <div class="paso-texto"><h2>Médico</h2><p>Elige con quién quieres atenderte.</p></div>
              @if (medicoId() && medicos().length > 1) { <button mat-button (click)="ir({ medico: null, fecha: null })">Cambiar</button> }
            </div>
            <div class="medicos">
              @for (m of medicosVisibles(); track m.id) {
                <button type="button" class="medico-opcion" [class.sel]="m.id === medicoId()" (click)="ir({ medico: m.id, fecha: null })">
                  <span class="avatar">{{ iniciales(m.nombres, m.apellidos) }}</span>
                  <span class="medico-info">
                    <strong>Dr(a). {{ m.nombres }} {{ m.apellidos }}</strong>
                    <small>CMP {{ m.cmp }}</small>
                    @for (linea of resumenHorario(m.horarioSemanal); track linea) { <small class="horario"><mat-icon>schedule</mat-icon>{{ linea }}</small> }
                  </span>
                  <span class="precios">
                    @for (t of m.tarifas; track t.tipoCita) { <small>{{ t.tipoCita === 'NUEVO' ? 'Nuevo' : 'Control' }} <strong>{{ soles(t.precio) }}</strong></small> }
                  </span>
                </button>
              } @empty {
                @if (!cargando()) { <div class="alerta info"><mat-icon>info</mat-icon>No hay médicos disponibles para esta especialidad.</div> }
              }
            </div>
          }

          <!-- 3 a 5. Tipo de cita, fecha y horario del médico elegido -->
          @if (d(); as d) {
            <div class="paso">
              <span class="num">3</span>
              <div class="paso-texto"><h2>Tipo de cita</h2><p>Lo detectamos según tus citas anteriores con este médico.</p></div>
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
              <span class="num">4</span>
              <div class="paso-texto"><h2>Elige una fecha</h2><p>Puedes reservar desde mañana hasta dentro de 30 días.</p></div>
            </div>
            <div class="semana-nav">
              <button mat-icon-button (click)="moverSemana(-7)" [disabled]="lunes() <= d.fechaMin" aria-label="Semana anterior"><mat-icon>chevron_left</mat-icon></button>
              <strong>{{ mes() }}</strong>
              <button mat-icon-button (click)="moverSemana(7)" [disabled]="sumarDias(lunes(), 7) > d.fechaMax" aria-label="Semana siguiente"><mat-icon>chevron_right</mat-icon></button>
            </div>
            <div class="dias">
              @for (dia of dias(); track dia.fecha) {
                <button type="button" class="dia" [class.sel]="dia.fecha === d.fecha" [disabled]="!dia.habil" (click)="ir({ fecha: dia.fecha })">
                  <small>{{ dia.nombre }}</small>
                  <strong>{{ dia.numero }}</strong>
                  <small class="nota">{{ dia.nota }}</small>
                </button>
              }
            </div>

            <div class="paso">
              <span class="num">5</span>
              <div class="paso-texto"><h2>Elige un horario</h2><p>{{ fechaLarga(d.fecha) }} · tu cita dura {{ d.duracionMin }} min ({{ d.cantidadBloques }} {{ d.cantidadBloques === 1 ? 'bloque' : 'bloques continuos' }}).</p></div>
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
              <div class="alerta info"><mat-icon>info</mat-icon>El médico no atiende este día.</div>
            }
          }
        </section>

        <aside class="tarjeta resumen">
          <p class="eyebrow gris">Resumen de tu cita</p>
          @if (medicoElegido(); as m) {
            <div class="medico">
              <span class="avatar">{{ iniciales(m.nombres, m.apellidos) }}</span>
              <div><strong>Dr(a). {{ m.nombres }} {{ m.apellidos }}</strong><small>{{ m.especialidad }}</small></div>
            </div>
          } @else {
            <div class="medico vacio-medico"><mat-icon>person_search</mat-icon><small>{{ especialidad() ? 'Elige un médico' : 'Elige una especialidad' }}</small></div>
          }
          <div class="filas-dato">
            <div><span class="k">Especialidad</span><span class="v">{{ especialidad() ?? '—' }}</span></div>
            <div><span class="k">Fecha</span><span class="v">{{ d() ? fechaLarga(d()!.fecha) : '—' }}</span></div>
            <div><span class="k">Hora</span><span class="v">{{ rango() ?? '—' }}</span></div>
            <div><span class="k">Tipo</span><span class="v">{{ d() ? (d()!.tipoCita === 'NUEVO' ? 'Nuevo' : 'Control') + ' · ' + d()!.duracionMin + ' min' : '—' }}</span></div>
            <div><span class="k">Monto</span><span class="v monto">{{ d() ? soles(d()!.precio) : '—' }}</span></div>
          </div>
          <div class="alerta info"><mat-icon>hourglass_top</mat-icon><span>Al continuar, tu horario queda apartado por <strong>15 minutos</strong> para que completes el pago.</span></div>
          <button mat-flat-button class="continuar" [disabled]="!hora() || enviando() || !!citaActiva()" (click)="reservar()">
            Continuar al pago <mat-icon iconPositionEnd>arrow_forward</mat-icon>
          </button>
        </aside>
      </div>
    </div>
  `,
  styles: `
    .mt { margin-top: 10px; }
    .layout { display: grid; grid-template-columns: minmax(0, 1fr) 360px; gap: 24px; align-items: start; }
    @media (max-width: 960px) { .layout { grid-template-columns: 1fr; } }
    .paso { display: flex; gap: 14px; align-items: flex-start; margin: 8px 0 16px; }
    .paso:not(:first-child) { margin-top: 32px; }
    .paso-texto { flex: 1; }
    .num { flex: none; display: grid; place-items: center; width: 32px; height: 32px; border-radius: 50%; background: var(--mf-verde-claro); color: var(--mf-verde); font-weight: 700; }
    .paso h2 { margin: 2px 0; font-size: 20px; }
    .paso p { margin: 0; color: var(--mf-gris); }
    .icono { flex: none; display: grid; place-items: center; width: 44px; height: 44px; border-radius: 10px; background: var(--mf-verde-claro); color: var(--mf-verde); }
    .opciones { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 10px; }
    .opcion { display: flex; align-items: center; gap: 12px; padding: 12px; border: 1px solid var(--mf-borde); border-radius: 12px; background: #fff; cursor: pointer; font: inherit; color: var(--mf-texto); text-align: left; }
    .opcion:hover { border-color: var(--mf-verde); background: var(--mf-verde-suave); }
    .opcion-texto { flex: 1; display: flex; flex-direction: column; }
    .opcion-texto small { color: var(--mf-gris); }
    .flecha { color: var(--mf-gris); }
    .elegido { display: flex; align-items: center; gap: 12px; padding: 10px 12px; border-radius: 12px; background: var(--mf-fondo); border: 1px solid var(--mf-borde); }
    .medicos { display: grid; gap: 10px; }
    .medico-opcion { display: flex; gap: 14px; align-items: flex-start; padding: 14px; border: 1px solid var(--mf-borde); border-radius: 12px; background: #fff; cursor: pointer; font: inherit; color: var(--mf-texto); text-align: left; }
    .medico-opcion:hover { border-color: var(--mf-verde); }
    .medico-opcion.sel { border-color: var(--mf-verde); box-shadow: 0 0 0 3px var(--mf-verde-suave); }
    .medico-info { flex: 1; display: flex; flex-direction: column; gap: 2px; min-width: 0; }
    .medico-info small { color: var(--mf-gris); }
    .horario { display: flex; align-items: center; gap: 4px; }
    .horario mat-icon { font-size: 15px; width: 15px; height: 15px; }
    .precios { display: flex; flex-direction: column; align-items: flex-end; gap: 2px; white-space: nowrap; }
    .precios small { color: var(--mf-gris); }
    .precios strong { color: var(--mf-verde); }
    @media (max-width: 600px) { .medico-opcion { flex-wrap: wrap; } .precios { flex-direction: row; gap: 12px; width: 100%; padding-left: 58px; } }
    .tipo { display: flex; align-items: center; gap: 16px; border: 1px solid var(--mf-borde); background: var(--mf-fondo); border-radius: 12px; padding: 16px; }
    .tipo .icono { width: 48px; height: 48px; }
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
    .vacio-medico { color: var(--mf-gris); }
    .avatar { flex: none; display: grid; place-items: center; width: 44px; height: 44px; border-radius: 50%; background: var(--mf-verde-claro); color: var(--mf-verde); font-weight: 800; }
    .monto { color: var(--mf-verde); font-size: 20px; }
    .continuar { width: 100%; height: 48px; margin-top: 8px; }
    @media (max-width: 600px) { .dias { gap: 4px; } .dia strong { font-size: 16px; } .dia .nota { display: none; } }
  `,
})
export class Reservar {
  private readonly reservas = inject(ReservaService);
  private readonly catalogo = inject(CatalogoService);
  private readonly router = inject(Router);
  protected readonly TIPO_CITA = TIPO_CITA;
  protected readonly fechaLarga = fechaLarga;
  protected readonly soles = soles;
  protected readonly iniciales = iniciales;
  protected readonly sumarDias = sumarDias;
  protected readonly resumenHorario = resumenHorario;
  protected readonly iconoEspecialidad = iconoEspecialidad;

  protected readonly especialidades = signal<Especialidad[]>([]);
  protected readonly especialidad = signal<string | null>(null);
  protected readonly medicos = signal<MedicoResumen[]>([]);
  protected readonly medicoId = signal<string | null>(null);
  protected readonly d = signal<Disponibilidad | null>(null);
  private readonly proxima = signal<Cita | null>(null);
  protected readonly cargando = signal(false);
  protected readonly enviando = signal(false);
  protected readonly error = signal('');
  protected readonly hora = signal<string | null>(null);

  /** La cita activa sale de la disponibilidad (si ya hay médico) o de "Mis citas" (antes de elegirlo). */
  protected readonly citaActiva = computed(() => this.d()?.citaActiva ?? this.proxima());
  protected readonly medicoElegido = computed(() => this.d()?.medico ?? this.medicos().find((m) => m.id === this.medicoId()) ?? null);
  /** Con un médico elegido, la lista se reduce a él; "Cambiar" vuelve a mostrarlos todos. */
  protected readonly medicosVisibles = computed(() => {
    const elegido = this.medicos().find((m) => m.id === this.medicoId());
    return elegido ? [elegido] : this.medicos();
  });

  protected readonly lunes = computed(() => {
    const f = this.d()?.fecha;
    return f ? sumarDias(f, 1 - diaSemana(f)) : '';
  });
  protected readonly mes = computed(() =>
    this.d()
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
        nota: fecha < d.fechaMin ? (fecha === sumarDias(d.fechaMin, -1) ? 'Hoy' : '') : !atiende ? 'No atiende' : '',
      };
    });
  });
  protected readonly inicioSel = computed(() => this.d()?.inicios.find((i) => i.horaInicio === this.hora()) ?? null);
  protected readonly rango = computed(() => (this.inicioSel() ? `${this.inicioSel()!.horaInicio} – ${this.inicioSel()!.horaFin}` : null));
  /** Bloques que ocupa el inicio elegido (1 o más según la duración). */
  protected readonly seleccionados = computed(() => {
    const d = this.d();
    const i = d?.bloques.findIndex((b) => b.horaInicio === this.hora()) ?? -1;
    return new Set(i < 0 || !d ? [] : d.bloques.slice(i, i + d.cantidadBloques).map((b) => b.horaInicio));
  });

  constructor() {
    void this.cargarInicial();
    inject(ActivatedRoute)
      .queryParamMap.pipe(takeUntilDestroyed(inject(DestroyRef)))
      .subscribe((q) => void this.aplicar(q.get('especialidad'), q.get('medico'), q.get('fecha')));
  }

  private async cargarInicial() {
    try {
      const [especialidades, citas] = await Promise.all([this.catalogo.especialidades(), this.reservas.misCitas(1)]);
      this.especialidades.set(especialidades);
      this.proxima.set(citas.proxima);
    } catch (e) {
      this.error.set(leerError(e).message);
    }
  }

  /** Sincroniza el estado con la URL: carga médicos al cambiar la especialidad y disponibilidad al elegir médico o fecha. */
  private async aplicar(especialidad: string | null, medicoId: string | null, fecha: string | null) {
    this.error.set('');
    this.cargando.set(true);
    try {
      if (especialidad !== this.especialidad()) {
        this.especialidad.set(especialidad);
        this.medicos.set(especialidad ? await this.catalogo.medicos(especialidad) : []);
      }
      // Con un solo médico en la especialidad, se elige solo.
      if (especialidad && !medicoId && this.medicos().length === 1) {
        this.ir({ medico: this.medicos()[0].id });
        return;
      }
      this.medicoId.set(medicoId);
      if (!medicoId) {
        this.d.set(null);
        this.hora.set(null);
        return;
      }
      const d = await this.reservas.disponibilidad(medicoId, fecha ?? undefined);
      if (d.fecha !== this.d()?.fecha || d.medico.id !== this.d()?.medico.id) this.hora.set(null);
      this.d.set(d);
      if (!this.esInicio(this.hora() ?? '')) this.hora.set(null);
    } catch (e) {
      this.error.set(leerError(e).message);
    } finally {
      this.cargando.set(false);
    }
  }

  protected ir(cambios: Record<string, string | null>) {
    void this.router.navigate([], { queryParams: cambios, queryParamsHandling: 'merge' });
  }

  protected esInicio(hora: string) {
    return !!this.d()?.inicios.some((i) => i.horaInicio === hora);
  }

  moverSemana(dias: number) {
    const d = this.d()!;
    let destino = sumarDias(this.lunes(), dias);
    if (destino < d.fechaMin) destino = d.fechaMin;
    // primer día de esa semana en que el médico atiende, dentro del rango
    for (let i = 0; i < 7; i++) {
      const f = sumarDias(destino, i);
      if (f > d.fechaMax) break;
      if (d.diasAtencion.includes(diaSemana(f)) && !d.fechasBloqueadas.includes(f)) {
        destino = f;
        break;
      }
    }
    this.ir({ fecha: destino });
  }

  async reservar() {
    const d = this.d();
    const hora = this.hora();
    if (!d || !hora) return;
    this.enviando.set(true);
    this.error.set('');
    try {
      const cita = await this.reservas.reservar(d.medico.id, d.fecha, hora);
      await this.router.navigate(['/paciente/pago', cita.id]);
    } catch (e) {
      this.error.set(leerError(e).message);
      this.hora.set(null);
      this.d.set(await this.reservas.disponibilidad(d.medico.id, d.fecha).catch(() => d));
    } finally {
      this.enviando.set(false);
    }
  }
}
