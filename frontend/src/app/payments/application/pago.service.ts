import { inject, Injectable } from '@angular/core';
import { PagoApi } from '../infrastructure/http/pago.api';

/** Pago simulado con Yape (RF03) y constancia (RF12). */
@Injectable({ providedIn: 'root' })
export class PagoService {
  private readonly api = inject(PagoApi);
  pagar = (citaId: string, comprobante: File, nroOperacion: string) => this.api.pagar(citaId, comprobante, nroOperacion);
  verConstancia = (citaId: string) => this.api.verConstancia(citaId);
}
