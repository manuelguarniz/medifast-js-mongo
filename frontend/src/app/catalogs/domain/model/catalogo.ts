import { TipoCita } from '../../../appointments/domain/model/cita';

export interface Tarifa { tipoCita: TipoCita; duracionMin: number; precio: number }
export interface HorarioSemanal { diaSemana: number; horaInicio: string; horaFin: string }
export interface Especialidad { nombre: string; medicos: number }

/** Médico para elegir en P2 (GET /api/medicos). */
export interface MedicoResumen {
  id: string;
  nombres: string;
  apellidos: string;
  especialidad: string;
  cmp: string;
  tarifas: Tarifa[];
  horarioSemanal: HorarioSemanal[];
}

export interface InfoConsultorio {
  consultorio: { nombre: string; direccion?: string; telefono?: string };
  yapeNumero: string;
}
