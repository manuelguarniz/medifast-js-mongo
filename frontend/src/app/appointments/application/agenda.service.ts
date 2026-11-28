import { inject, Injectable } from '@angular/core';
import { AgendaApi } from '../infrastructure/http/agenda.api';
import { AccionMedico } from '../domain/model/cita';

/** Casos de uso del médico: agenda (RF04) y acciones sobre la cita (RF08, RF13, RF14). */
@Injectable({ providedIn: 'root' })
export class AgendaService {
  private readonly api = inject(AgendaApi);
  agenda = (vista: string, fecha?: string, estado?: string | null) => this.api.agenda(vista, fecha, estado);
  detalle = (id: string) => this.api.detalle(id);
  ejecutar = (id: string, accion: AccionMedico, observacion?: string) => this.api.accion(id, accion, observacion);
}
