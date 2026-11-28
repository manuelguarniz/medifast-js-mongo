import { inject, Injectable } from '@angular/core';
import { CitasApi } from '../infrastructure/http/citas.api';

/** Casos de uso del paciente: reservar (RF01, RF05), ver sus citas (RF10) y la confirmación en PDF (RF15). */
@Injectable({ providedIn: 'root' })
export class ReservaService {
  private readonly api = inject(CitasApi);

  disponibilidad = (medicoId: string, fecha?: string) => this.api.disponibilidad(medicoId, fecha);
  reservar = (medicoId: string, fecha: string, horaInicio: string) => this.api.reservar(medicoId, fecha, horaInicio);
  misCitas = (pagina = 1) => this.api.misCitas(pagina);
  cita = (id: string) => this.api.cita(id);
  descargarConfirmacion = (id: string) => this.api.descargarConfirmacion(id);
}
