import mongoose from 'mongoose';

/** Estados del pago (RN-05). */
export const ESTADOS_PAGO = Object.freeze({ POR_VALIDAR: 'POR_VALIDAR', VALIDADO: 'VALIDADO', RECHAZADO: 'RECHAZADO' });

/** Tipos de constancia aceptados (RN-11). */
export const TIPOS_COMPROBANTE = Object.freeze(['image/jpeg', 'image/png', 'application/pdf']);

/**
 * Pago simulado con Yape. Vive embebido en la cita (decisión D6, relación 1:1) y se crea al adjuntar la constancia
 * (RN-07, RN-11).
 */
export const pagoSchema = new mongoose.Schema(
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
