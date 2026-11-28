import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { AgendaService } from '../../application/agenda.service';
import { Agenda as AgendaModelo, Cita } from '../../domain/model/cita';
import { aIso, deIso, fechaCorta, fechaLarga, sumarDias, diaSemana } from '../../../shared/domain/model/fechas';
import { ESTADO_CITA, ESTADOS_CITA, numeroCita, TIPO_CITA } from '../../domain/model/etiquetas';
import { leerError } from '../../../shared/infrastructure/http/http';
import { EstadoChip } from '../estado-chip/estado-chip';

const POR_PAGINA = 10;

/** P7 — Agenda del médico con filtros por día, semana y estado (RF04). */
@Component({
  selector: 'app-agenda',
  imports: [RouterLink, FormsModule, MatButtonModule, MatButtonToggleModule, MatIconModule, MatSelectModule, MatFormFieldModule, MatInputModule, MatDatepickerModule, MatPaginatorModule, MatProgressBarModule, EstadoChip],
  template: `
    <div class="pagina">
      <p class="eyebrow">Mi jornada</p>
      <h1 class="titulo">Agenda</h1>
      <p class="subtitulo">{{ subtitulo() }}</p>

      <section class="tarjeta filtros">
        <mat-button-toggle-group [value]="vista()" (change)="ir({ vista: $event.value, pagina: null })" hideSingleSelectionIndicator>
          <mat-button-toggle value="dia">Día</mat-button-toggle>
          <mat-button-toggle value="semana">Semana</mat-button-toggle>
        </mat-button-toggle-group>
        <div class="navegacion">
          <button mat-icon-button (click)="mover(-1)" aria-label="Anterior"><mat-icon>chevron_left</mat-icon></button>
          <mat-form-field appearance="outline" class="fecha" subscriptSizing="dynamic">
            <input matInput [matDatepicker]="dp" [ngModel]="fechaDate()" (dateChange)="ir({ fecha: $event.value ? aIso($event.value) : null, pagina: null })" />
            <mat-datepicker-toggle matIconPrefix [for]="dp" />
            <mat-datepicker #dp />
          </mat-form-field>
          <button mat-icon-button (click)="mover(1)" aria-label="Siguiente"><mat-icon>chevron_right</mat-icon></button>
          <button mat-button (click)="ir({ fecha: null, pagina: null })">Hoy</button>
        </div>
        <mat-form-field appearance="outline" class="estado" subscriptSizing="dynamic">
          <mat-select [value]="estado()" (selectionChange)="ir({ estado: $event.value, pagina: null })" placeholder="Todos los estados">
            <mat-option [value]="null">Todos los estados</mat-option>
            @for (e of ESTADOS; track e) { <mat-option [value]="e">{{ ESTADO_CITA[e] }}</mat-option> }
          </mat-select>
        </mat-form-field>
      </section>

      @if (cargando()) { <mat-progress-bar mode="indeterminate" /> }
      @if (error()) { <div class="alerta error"><mat-icon>error</mat-icon>{{ error() }}</div> }

      @if (agenda(); as a) {
        <div class="grid-kpi">
          <div class="kpi"><div class="etiqueta">{{ vista() === 'semana' ? 'Citas de la semana' : 'Citas del día' }} <mat-icon>event_note</mat-icon></div><div class="valor">{{ a.indicadores.total }}</div><div class="nota">{{ notaHorario() }}</div></div>
          <div class="kpi"><div class="etiqueta">Por validar <mat-icon class="ambar">schedule</mat-icon></div><div class="valor">{{ a.indicadores.porValidar }}</div><div class="nota ambar">Pagos por revisar</div></div>
          <div class="kpi"><div class="etiqueta">Confirmadas <mat-icon class="azul">verified</mat-icon></div><div class="valor">{{ a.indicadores.programadas }}</div><div class="nota azul">Pago enviado</div></div>
          <div class="kpi"><div class="etiqueta">Atendidas <mat-icon class="verde">task_alt</mat-icon></div><div class="valor">{{ a.indicadores.atendidas }}</div><div class="nota verde">Hasta ahora</div></div>
        </div>

        @if (a.citas.length) {
          <section class="tarjeta lista">
            @for (grupo of grupos(); track grupo.fecha) {
              @if (vista() === 'semana') { <h3 class="dia">{{ fechaLarga(grupo.fecha) }} <small>{{ grupo.total }} {{ grupo.total === 1 ? 'cita' : 'citas' }}</small></h3> }
              @for (c of grupo.citas; track c.id) {
                <a class="fila" [routerLink]="['/medico/citas', c.id]" [queryParams]="volver()">
                  <span class="hora mono">{{ c.horaInicio }}<small>{{ c.horaFin }}</small></span>
                  <span class="paciente"><strong>{{ c.paciente.nombres }} {{ c.paciente.apellidos }}</strong><small>N.º {{ numeroCita(c.numero) }} · {{ TIPO_CITA[c.tipoCita] }} · {{ c.paciente.tipoDocumento }} {{ c.paciente.numeroDocumento }}</small></span>
                  <span class="estados"><app-estado [cita]="c.estado" /><app-estado [pago]="c.estadoPago" /></span>
                  <mat-icon class="ir">chevron_right</mat-icon>
                </a>
              }
            }
            @if (a.citas.length > POR_PAGINA) {
              <mat-paginator [length]="a.citas.length" [pageSize]="POR_PAGINA" [pageIndex]="pagina() - 1" [hidePageSize]="true" (page)="cambiarPagina($event)" />
            }
          </section>
        } @else {
          <section class="tarjeta vacio">
            <mat-icon>calendar_today</mat-icon>
            <h3>No hay citas para {{ vista() === 'semana' ? 'esta semana' : 'este día' }}</h3>
            <p>Cuando un paciente reserve, su cita aparecerá aquí.</p>
            @if (vista() === 'dia') { <button mat-stroked-button (click)="ir({ vista: 'semana' })">Ver la semana</button> }
          </section>
        }
      }
    </div>
  `,
  styles: `
    .filtros { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; margin-bottom: 16px; padding: 16px 20px; }
    .navegacion { display: flex; align-items: center; gap: 4px; }
    .fecha { width: 190px; }
    .estado { width: 220px; }
    @media (max-width: 700px) { .filtros > * { width: 100%; } .estado { width: 100%; } .navegacion { justify-content: space-between; } .fecha { flex: 1; } }
    .ambar { color: var(--mf-ambar) !important; } .azul { color: var(--mf-azul) !important; } .verde { color: var(--mf-verde) !important; }
    .lista { padding: 8px 12px; }
    .dia { margin: 16px 8px 4px; font-size: 15px; display: flex; justify-content: space-between; }
    .dia small { color: var(--mf-gris); font-weight: 500; }
    .fila { display: flex; align-items: center; gap: 16px; padding: 14px 8px; border-bottom: 1px solid var(--mf-borde); color: inherit; text-decoration: none; border-radius: 10px; }
    .fila:hover { background: var(--mf-fondo); }
    .hora { display: flex; flex-direction: column; font-weight: 700; width: 56px; }
    .hora small { color: var(--mf-gris); font-weight: 500; }
    .paciente { flex: 1; display: flex; flex-direction: column; min-width: 0; }
    .paciente small { color: var(--mf-gris); }
    .estados { display: flex; gap: 6px; flex-wrap: wrap; justify-content: flex-end; }
    .ir { color: var(--mf-gris); }
    @media (max-width: 600px) { .fila { flex-wrap: wrap; } .estados { width: 100%; justify-content: flex-start; padding-left: 72px; } .ir { display: none; } }
  `,
})
export class Agenda {
  private readonly servicio = inject(AgendaService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected readonly ESTADOS = ESTADOS_CITA;
  protected readonly ESTADO_CITA = ESTADO_CITA;
  protected readonly TIPO_CITA = TIPO_CITA;
  protected readonly POR_PAGINA = POR_PAGINA;
  protected readonly fechaLarga = fechaLarga;
  protected readonly numeroCita = numeroCita;
  protected readonly aIso = aIso;

  protected readonly agenda = signal<AgendaModelo | null>(null);
  protected readonly cargando = signal(false);
  protected readonly error = signal('');
  protected readonly pagina = signal(1);
  protected readonly vista = computed(() => this.agenda()?.vista ?? 'dia');
  protected readonly estado = computed(() => this.agenda()?.estado ?? null);
  protected readonly fechaDate = computed(() => (this.agenda() ? deIso(this.agenda()!.fecha) : null));
  protected readonly volver = computed(() => ({ vista: this.vista(), fecha: this.agenda()?.fecha, estado: this.estado() }));

  protected readonly subtitulo = computed(() => {
    const a = this.agenda();
    if (!a) return '';
    return a.vista === 'semana' ? `Semana del ${fechaCorta(a.desde)} al ${fechaCorta(a.hasta)}` : fechaLarga(a.fecha, true);
  });
  protected readonly notaHorario = computed(() => {
    const a = this.agenda();
    if (!a) return '';
    if (a.vista === 'semana') return `Atención de lunes a sábado`;
    const tramo = a.horarioSemanal.filter((t) => t.diaSemana === diaSemana(a.fecha));
    return tramo.length ? `De ${tramo[0].horaInicio} a ${tramo.at(-1)!.horaFin}` : 'Sin atención este día';
  });
  protected readonly grupos = computed(() => {
    const a = this.agenda();
    if (!a) return [];
    const pagina = a.citas.slice((this.pagina() - 1) * POR_PAGINA, this.pagina() * POR_PAGINA);
    const mapa = new Map<string, Cita[]>();
    pagina.forEach((c) => mapa.set(c.fecha, [...(mapa.get(c.fecha) ?? []), c]));
    return [...mapa].map(([fecha, citas]) => ({ fecha, citas, total: a.citas.filter((c) => c.fecha === fecha).length }));
  });

  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed(inject(DestroyRef))).subscribe((q) => {
      this.pagina.set(Math.max(1, Number(q.get('pagina')) || 1));
      void this.cargar(q.get('vista') ?? 'dia', q.get('fecha') ?? undefined, q.get('estado'));
    });
  }

  private async cargar(vista: string, fecha?: string, estado?: string | null) {
    this.cargando.set(true);
    this.error.set('');
    try {
      this.agenda.set(await this.servicio.agenda(vista, fecha, estado));
    } catch (e) {
      this.error.set(leerError(e).message);
    } finally {
      this.cargando.set(false);
    }
  }

  ir(cambios: Record<string, string | number | null>) {
    void this.router.navigate([], { queryParams: cambios, queryParamsHandling: 'merge' });
  }

  mover(sentido: number) {
    const a = this.agenda();
    if (a) this.ir({ fecha: sumarDias(a.fecha, sentido * (a.vista === 'semana' ? 7 : 1)), pagina: null });
  }

  cambiarPagina(e: PageEvent) {
    this.ir({ pagina: e.pageIndex + 1 });
  }
}
