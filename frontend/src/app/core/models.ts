export type Rol = 'PACIENTE' | 'MEDICO';
export type TipoDocumento = 'DNI' | 'CE';
export type TipoCita = 'NUEVO' | 'CONTROL';
export type EstadoCita = 'PENDIENTE_PAGO' | 'PROGRAMADA' | 'ATENDIDA' | 'NO_ASISTIO' | 'CANCELADA';
export type EstadoPago = 'POR_VALIDAR' | 'VALIDADO' | 'RECHAZADO';

export interface Usuario {
  id: string;
  rol: Rol;
  tipoDocumento: TipoDocumento;
  numeroDocumento: string;
  nombres: string;
  apellidos: string;
  especialidad?: string;
}

export interface Pago {
  monto: number;
  nroOperacion: string | null;
  comprobanteTipo: string;
  estado: EstadoPago;
  fechaPago: string;
  validadoEn: string | null;
}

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

export interface Paginacion {
  actual: number;
  totalPaginas: number;
  totalFilas: number;
  porPagina: number;
  inicio: number;
  fin: number;
}

export interface Bloque { horaInicio: string; horaFin: string; libre: boolean; ocupado: boolean; bloqueado: boolean }

export interface Tarifa { tipoCita: TipoCita; duracionMin: number; precio: number }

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

export interface HorarioSemanal { diaSemana: number; horaInicio: string; horaFin: string }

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

export interface DetalleCita extends Cita {
  contacto: { celular?: string; correo?: string };
  iniciada: boolean;
  acciones: { validar: boolean; rechazar: boolean; atendida: boolean; noAsistio: boolean; cancelar: boolean };
}

export interface ReporteCitas {
  filtros: { desde: string; hasta: string; estado: EstadoCita | null };
  total: number;
  totales: Record<EstadoCita, number>;
  porcentajes: { atendidas: number; canceladas: number; noAsistieron: number };
  filas: Cita[];
  paginacion: Paginacion;
}

export interface ReportePagos {
  filtros: { desde: string; hasta: string };
  cantidad: number;
  total: number;
  ticketPromedio: number;
  filas: Cita[];
  paginacion: Paginacion;
}

export interface Perfil {
  tipoDocumento: TipoDocumento;
  numeroDocumento: string;
  nombres: string;
  apellidos: string;
  fechaNacimiento: string;
  celular: string;
  correo: string;
}

export interface InfoConsultorio {
  consultorio: { nombre: string; direccion?: string; telefono?: string };
  yapeNumero: string;
}

export interface ApiError { message: string; errors?: Record<string, string>; code?: string; data?: { citaId?: string } }
