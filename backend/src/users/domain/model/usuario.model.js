import mongoose from 'mongoose';
import { ROLES, TIPOS_DOCUMENTO } from './rol.js';
import { TIPOS_CITA } from '../../../appointments/domain/model/estados.js';
import { FECHA_RE, HORA_RE } from '../../../shared/domain/model/fechas.js';

const { Schema } = mongoose;

/** Perfil del paciente: datos administrativos (RN-10: sin información clínica). */
const perfilPacienteSchema = new Schema(
  {
    fechaNacimiento: { type: Date, required: true },
    celular: { type: String, required: true, match: /^9\d{8}$/ },
    correo: { type: String, required: true, lowercase: true, trim: true, maxlength: 150 },
  },
  { _id: false },
);

const tarifaSchema = new Schema(
  {
    tipoCita: { type: String, enum: Object.values(TIPOS_CITA), required: true },
    duracionMin: { type: Number, required: true, min: 1 },
    precio: { type: Number, required: true, min: 0.01 },
  },
  { _id: false },
);

const horarioSemanalSchema = new Schema(
  {
    diaSemana: { type: Number, required: true, min: 1, max: 7 },
    horaInicio: { type: String, required: true, match: HORA_RE },
    horaFin: { type: String, required: true, match: HORA_RE },
  },
  { _id: false },
);

/** Fecha (o tramo de una fecha) sin atención; sin horas = todo el día. */
const bloqueoSchema = new Schema(
  {
    fecha: { type: String, required: true, match: FECHA_RE },
    horaInicio: { type: String, match: HORA_RE, default: null },
    horaFin: { type: String, match: HORA_RE, default: null },
    motivo: { type: String, maxlength: 200 },
  },
  { _id: false },
);

/** Perfil del médico: datos profesionales y configuración de su agenda. */
const perfilMedicoSchema = new Schema(
  {
    consultorioId: { type: Schema.Types.ObjectId, ref: 'Consultorio', required: true },
    cmp: { type: String, required: true, trim: true, maxlength: 10 },
    especialidad: { type: String, required: true, trim: true, maxlength: 100 },
    tarifas: { type: [tarifaSchema], default: [] },
    horarioSemanal: { type: [horarioSemanalSchema], default: [] },
    bloqueos: { type: [bloqueoSchema], default: [] },
  },
  { _id: false },
);

/** Cuenta de acceso (login por n.º de documento, RN-12) con el perfil embebido según el rol (decisión D1). */
const usuarioSchema = new Schema(
  {
    tipoDocumento: { type: String, enum: TIPOS_DOCUMENTO, required: true },
    numeroDocumento: { type: String, required: true, uppercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    rol: { type: String, enum: Object.values(ROLES), required: true },
    activo: { type: Boolean, default: true },
    nombres: { type: String, required: true, trim: true, maxlength: 100 },
    apellidos: { type: String, required: true, trim: true, maxlength: 100 },
    /** Solo en rol PACIENTE. */
    perfilPaciente: { type: perfilPacienteSchema, default: undefined },
    /** Solo en rol MEDICO. */
    perfilMedico: { type: perfilMedicoSchema, default: undefined },
  },
  { timestamps: true, collection: 'usuarios' },
);

usuarioSchema.index({ numeroDocumento: 1 }, { unique: true });
usuarioSchema.index(
  { 'perfilPaciente.correo': 1 },
  { unique: true, partialFilterExpression: { 'perfilPaciente.correo': { $exists: true } } },
);
usuarioSchema.index(
  { 'perfilMedico.cmp': 1 },
  { unique: true, partialFilterExpression: { 'perfilMedico.cmp': { $exists: true } } },
);

usuarioSchema.pre('validate', function validarDocumentoYPerfil(next) {
  const doc = this.numeroDocumento ?? '';
  const valido = this.tipoDocumento === 'DNI' ? /^\d{8}$/.test(doc) : /^[0-9A-Z]{9,12}$/.test(doc);
  if (!valido) this.invalidate('numeroDocumento', 'Número de documento inválido.');
  if (this.rol === ROLES.PACIENTE && !this.perfilPaciente) this.invalidate('perfilPaciente', 'Faltan los datos del paciente.');
  if (this.rol === ROLES.MEDICO && !this.perfilMedico) this.invalidate('perfilMedico', 'Faltan los datos del médico.');
  // Un perfil por rol: un usuario no mezcla datos de paciente y de médico.
  if (this.rol === ROLES.PACIENTE && this.perfilMedico) this.invalidate('perfilMedico', 'Un paciente no tiene perfil de médico.');
  if (this.rol === ROLES.MEDICO && this.perfilPaciente) this.invalidate('perfilPaciente', 'Un médico no tiene perfil de paciente.');
  next();
});

usuarioSchema.virtual('nombreCompleto').get(function nombreCompleto() {
  return `${this.nombres} ${this.apellidos}`;
});

export default mongoose.model('Usuario', usuarioSchema);
