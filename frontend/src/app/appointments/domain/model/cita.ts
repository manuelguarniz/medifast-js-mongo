import { TipoDocumento } from '../../../auth/domain/model/usuario';
import { Paginacion } from '../../../shared/domain/model/paginacion';
import { EstadoPago, Pago } from '../../../payments/domain/model/pago';
import { HorarioSemanal, MedicoResumen } from '../../../catalogs/domain/model/catalogo';

export type TipoCita = 'NUEVO' | 'CONTROL';
export type EstadoCita = 'PENDIENTE_PAGO' | 'PROGRAMADA' | 'ATENDIDA' | 'NO_ASISTIO' | 'CANCELADA';

/** Cita tal como la devuelve el API (backend: appointments/domain/dto/cita.dto.js). */
export interface Cita {
  id: string;
  numero: number;
  tipoCita: TipoCita;
  estado: EstadoCita;
  estadoPago: EstadoPago | null;
  fecha: string;
  horaInicio: string;
  horaFin: string;
  inicio: string;
  monto: number | null;
  expiraEn: string | null;
  vencida: boolean;
  segundosRestantes: number;
  observacion: string | null;
  canceladaPor: 'SISTEMA' | 'MEDICO' | null;
  tieneConstancia: boolean;
  paciente: { id: string; nombres: string; apellidos: string; tipoDocumento: TipoDocumento; numeroDocumento: string };
  medico: { id: string; nombres: string; apellidos: string; especialidad: string };
  pago: Pago | null;
}

export interface Bloque { horaInicio: string; horaFin: string; libre: boolean; ocupado: boolean; bloqueado: boolean }

/** Disponibilidad de un médico en una fecha (P2, RF05). */
export interface Disponibilidad {
  tipoCita: TipoCita;
  duracionMin: number;
  precio: number;
  cantidadBloques: number;
  fechaMin: string;
  fechaMax: string;
  fecha: string;
  inicios: { horaInicio: string; horaFin: string }[];
  bloques: Bloque[];
  diasAtencion: number[];
  fechasBloqueadas: string[];
  medico: MedicoResumen;
  citaActiva: Cita | null;
}

/** Próxima cita + historial del paciente (P5). */
export interface MisCitas {
  proxima: Cita | null;
  historial: Cita[];
  paginacion: Paginacion;
}

/** Agenda del médico (P7). */
export interface Agenda {
  vista: 'dia' | 'semana';
  fecha: string;
  estado: EstadoCita | null;
  desde: string;
  hasta: string;
  hoy: string;
  citas: Cita[];
  indicadores: { total: number; porValidar: number; programadas: number; atendidas: number };
  horarioSemanal: HorarioSemanal[];
}

export type AccionMedico = 'validar' | 'rechazar' | 'atendida' | 'no-asistio' | 'cancelar';

/** Detalle de la cita para el médico (P8), con las acciones que permite su estado. */
export interface DetalleCita extends Cita {
  contacto: { celular?: string; correo?: string };
  iniciada: boolean;
  acciones: { validar: boolean; rechazar: boolean; atendida: boolean; noAsistio: boolean; cancelar: boolean };
}
