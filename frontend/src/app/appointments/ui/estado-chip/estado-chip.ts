import { Component, computed, input } from '@angular/core';
import { ESTADO_CITA } from '../../domain/model/etiquetas';
import { ESTADO_PAGO } from '../../../payments/domain/model/pago';
import { EstadoCita } from '../../domain/model/cita';
import { EstadoPago } from '../../../payments/domain/model/pago';

const COLORES: Record<string, string> = {
  PENDIENTE_PAGO: 'ambar', PROGRAMADA: 'azul', ATENDIDA: 'verde', NO_ASISTIO: 'gris', CANCELADA: 'rojo',
  POR_VALIDAR: 'ambar', VALIDADO: 'verde', RECHAZADO: 'rojo', VENCIDA: 'gris',
};

/** Etiqueta de estado de cita o de pago con su color. */
@Component({
  selector: 'app-estado',
  template: `<span class="chip" [class]="'chip ' + color()">{{ texto() }}</span>`,
  styles: `
    .chip { display: inline-flex; align-items: center; padding: 3px 10px; border-radius: 999px; font-size: 12px; font-weight: 600; white-space: nowrap; }
    .ambar { background: #fef3c7; color: #92400e; }
    .azul { background: #e0f2fe; color: #075985; }
    .verde { background: #d1fae5; color: #065f46; }
    .gris { background: #f1f5f9; color: #475569; }
    .rojo { background: #fee2e2; color: #991b1b; }
  `,
})
export class EstadoChip {
  readonly cita = input<EstadoCita | null>(null);
  readonly pago = input<EstadoPago | null>(null);
  readonly vencida = input(false);
  protected readonly clave = computed(() => (this.vencida() ? 'VENCIDA' : (this.cita() ?? this.pago() ?? '')));
  protected readonly color = computed(() => COLORES[this.clave()] ?? 'gris');
  protected readonly texto = computed(() => {
    if (this.vencida()) return 'Vencida';
    const c = this.cita();
    if (c) return ESTADO_CITA[c];
    const p = this.pago();
    return p ? ESTADO_PAGO[p] : 'Sin pago';
  });
}
