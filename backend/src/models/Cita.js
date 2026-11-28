import mongoose from 'mongoose';
import { CANCELADA_POR, ESTADOS_ACTIVOS, ESTADOS_CITA, ESTADOS_PAGO, TIPOS_CITA, TIPOS_COMPROBANTE } from './enums.js';
import { FECHA_RE, HORA_RE } from '../utils/fechas.js';

const { Schema } = mongoose;

/** Pago simulado con Yape; se crea al adjuntar la constancia (decisión D6, RN-07, RN-11). */
const pagoSchema = new Schema(
  {
    metodo: { type: String, default: 'YAPE_SIMULADO' },
    monto: { type: Number, required: true, min: 0.01 },
    nroOperacion: { type: String, match: /^\d{1,30}$/, default: null },
    comprobanteRuta: { type: String, required: true },
    comprobanteTipo: { type: String, enum: TIPOS_COMPROBANTE, required: true },
    estado: { type: String, enum: Object.values(ESTADOS_PAGO), default: ESTADOS_PAGO.POR_VALIDAR },
    fechaPago: { type: Date, default: Date.now },
    validadoEn: { type: Date, default: null },
  },
  { _id: false },
);

/** Copia de los datos del paciente y del médico al momento de la cita (decisión D7, reemplaza v_cita). */
const pacienteSnapshot = new Schema(
  { nombres: String, apellidos: String, tipoDocumento: String, numeroDocumento: String },
  { _id: false },
);
const medicoSnapshot = new Schema({ nombres: String, apellidos: String, especialidad: String }, { _id: false });

const citaSchema = new Schema(
  {
    numero: { type: Number, required: true },
    pacienteId: { type: Schema.Types.ObjectId, ref: 'Usuario', required: true },
    medicoId: { type: Schema.Types.ObjectId, ref: 'Usuario', required: true },
    tipoCita: { type: String, enum: Object.values(TIPOS_CITA), required: true },
    estado: { type: String, enum: Object.values(ESTADOS_CITA), default: ESTADOS_CITA.PENDIENTE_PAGO },
    /** true mientras la cita está PENDIENTE_PAGO o PROGRAMADA (decisión D5). */
    activa: { type: Boolean, required: true },
    fecha: { type: String, required: true, match: FECHA_RE },
    horaInicio: { type: String, required: true, match: HORA_RE },
    horaFin: { type: String, required: true, match: HORA_RE },
    inicio: { type: Date, required: true },
    /** Instante de inicio de cada bloque que ocupa (decisión D4, RN-01). */
    slots: { type: [Date], required: true, validate: (v) => v.length > 0 },
    expiraEn: { type: Date, default: null },
    observacion: { type: String, maxlength: 500, default: null },
    canceladaPor: { type: String, enum: [...Object.values(CANCELADA_POR), null], default: null },
    paciente: { type: pacienteSnapshot, required: true },
    medico: { type: medicoSnapshot, required: true },
    pago: { type: pagoSchema, default: undefined },
  },
  { timestamps: true, collection: 'citas' },
);

export const INDICE_RN01 = 'uq_cita_slot_activo';
export const INDICE_RN09 = 'uq_cita_paciente_activo';

citaSchema.index({ numero: 1 }, { unique: true });
// RN-01: un bloque de un médico pertenece como máximo a una cita activa.
citaSchema.index({ medicoId: 1, slots: 1 }, { unique: true, partialFilterExpression: { activa: true }, name: INDICE_RN01 });
// RN-09: un paciente tiene como máximo una cita activa.
citaSchema.index({ pacienteId: 1 }, { unique: true, partialFilterExpression: { activa: true }, name: INDICE_RN09 });
citaSchema.index({ medicoId: 1, fecha: 1, horaInicio: 1 });
citaSchema.index({ pacienteId: 1, inicio: -1 });
citaSchema.index({ estado: 1, expiraEn: 1 });
citaSchema.index({ medicoId: 1, 'pago.estado': 1, 'pago.validadoEn': 1 });
citaSchema.index({ pacienteId: 1, medicoId: 1, estado: 1 });

citaSchema.pre('validate', function sincronizarActiva(next) {
  this.activa = ESTADOS_ACTIVOS.includes(this.estado);
  if (this.estado === ESTADOS_CITA.CANCELADA && (!this.observacion || !this.canceladaPor)) {
    this.invalidate('observacion', 'Toda cancelación lleva observación y responsable (RN-13).');
  }
  next();
});

/** Devuelve qué índice único violó un error E11000, si es de RN-01 o RN-09. */
export function indiceViolado(error) {
  if (error?.code !== 11000) return null;
  const texto = `${error.message ?? ''} ${JSON.stringify(error.keyPattern ?? {})}`;
  if (texto.includes(INDICE_RN09) || (error.keyPattern && 'pacienteId' in error.keyPattern && !('slots' in error.keyPattern))) return INDICE_RN09;
  if (texto.includes(INDICE_RN01) || (error.keyPattern && 'slots' in error.keyPattern)) return INDICE_RN01;
  return null;
}

export default mongoose.model('Cita', citaSchema);
