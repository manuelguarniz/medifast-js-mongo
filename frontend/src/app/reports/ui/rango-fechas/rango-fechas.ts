import { Component, computed, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatChipsModule } from '@angular/material/chips';
import { aIso, deIso, sumarDias, diaSemana } from '../../../shared/domain/model/fechas';

export interface Rango { desde: string; hasta: string }

const hoyIso = () => aIso(new Date());

/** Selector de período con atajos (Hoy, Esta semana, Este mes, Mes anterior) para P9 y P10. */
@Component({
  selector: 'app-rango-fechas',
  imports: [FormsModule, MatDatepickerModule, MatFormFieldModule, MatInputModule, MatChipsModule],
  template: `
    <mat-form-field appearance="outline" subscriptSizing="dynamic" class="rango">
      <mat-label>Período</mat-label>
      <mat-date-range-input [rangePicker]="picker">
        <input matStartDate [ngModel]="desdeDate()" (dateChange)="inicio = $event.value" placeholder="Desde" />
        <input matEndDate [ngModel]="hastaDate()" (dateChange)="fin($event.value)" placeholder="Hasta" />
      </mat-date-range-input>
      <mat-datepicker-toggle matIconSuffix [for]="picker" />
      <mat-date-range-picker #picker />
    </mat-form-field>
    <mat-chip-listbox aria-label="Atajos de período">
      @for (a of atajos(); track a.texto) {
        <mat-chip-option [selected]="a.desde === valor().desde && a.hasta === valor().hasta" (click)="cambio.emit({ desde: a.desde, hasta: a.hasta })">{{ a.texto }}</mat-chip-option>
      }
    </mat-chip-listbox>
  `,
  styles: `:host { display: flex; gap: 12px; flex-wrap: wrap; align-items: center; } .rango { width: 270px; } @media (max-width: 600px) { .rango { width: 100%; } }`,
})
export class RangoFechas {
  readonly valor = input.required<Rango>();
  /** Último día hábil de la semana para el atajo "Esta semana" (6 = sábado). */
  readonly finSemana = input(6);
  readonly cambio = output<Rango>();
  protected inicio: Date | null = null;
  protected readonly desdeDate = computed(() => deIso(this.valor().desde));
  protected readonly hastaDate = computed(() => deIso(this.valor().hasta));

  protected readonly atajos = computed(() => {
    const hoy = hoyIso();
    const lunes = sumarDias(hoy, 1 - diaSemana(hoy));
    const d = new Date();
    const mes = (offset: number) => {
      const primero = new Date(d.getFullYear(), d.getMonth() + offset, 1);
      const ultimo = new Date(d.getFullYear(), d.getMonth() + offset + 1, 0);
      return { desde: aIso(primero), hasta: aIso(ultimo) };
    };
    return [
      { texto: 'Hoy', desde: hoy, hasta: hoy },
      { texto: 'Esta semana', desde: lunes, hasta: sumarDias(lunes, this.finSemana() - 1) },
      { texto: 'Este mes', ...mes(0) },
      { texto: 'Mes anterior', ...mes(-1) },
    ];
  });

  protected fin(valor: Date | null) {
    if (valor && this.inicio) this.cambio.emit({ desde: aIso(this.inicio), hasta: aIso(valor) });
  }
}
