import { ESTADOS_CITA } from '../model/estados.js';

/** Convierte una cita en el DTO que consume el frontend (equivale a v_cita + CitaPacienteDto de medifast). */
export function citaDto(cita, { ahora = new Date(), precioTarifa } = {}) {
  const pendiente = cita.estado === ESTADOS_CITA.PENDIENTE_PAGO;
  const vencida = pendiente && (!cita.expiraEn || cita.expiraEn <= ahora);
  const segundosRestantes = pendiente && !vencida ? Math.floor((cita.expiraEn - ahora) / 1000) : 0;
  return {
    id: String(cita._id),
    numero: cita.numero,
    tipoCita: cita.tipoCita,
    estado: cita.estado,
    estadoPago: cita.pago?.estado ?? null,
    fecha: cita.fecha,
    horaInicio: cita.horaInicio,
    horaFin: cita.horaFin,
    inicio: cita.inicio,
    monto: cita.pago?.monto ?? precioTarifa ?? null,
    expiraEn: cita.expiraEn,
    vencida,
    segundosRestantes,
    observacion: cita.observacion,
    canceladaPor: cita.canceladaPor,
    tieneConstancia: Boolean(cita.pago?.comprobanteRuta),
    paciente: {
      id: String(cita.pacienteId),
      nombres: cita.paciente.nombres,
      apellidos: cita.paciente.apellidos,
      tipoDocumento: cita.paciente.tipoDocumento,
      numeroDocumento: cita.paciente.numeroDocumento,
    },
    medico: {
      id: String(cita.medicoId),
      nombres: cita.medico.nombres,
      apellidos: cita.medico.apellidos,
      especialidad: cita.medico.especialidad,
    },
    pago: cita.pago
      ? {
          monto: cita.pago.monto,
          nroOperacion: cita.pago.nroOperacion,
          comprobanteTipo: cita.pago.comprobanteTipo,
          estado: cita.pago.estado,
          fechaPago: cita.pago.fechaPago,
          validadoEn: cita.pago.validadoEn,
        }
      : null,
    creadoEn: cita.createdAt,
    actualizadoEn: cita.updatedAt,
  };
}
