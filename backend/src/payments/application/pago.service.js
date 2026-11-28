import * as citas from '../../appointments/infrastructure/persistence/cita.repository.js';
import * as almacenamiento from '../infrastructure/storage/almacenamiento-local.js';
import { CANCELADA_POR, ESTADOS_CITA } from '../../appointments/domain/model/estados.js';
import { ESTADOS_PAGO } from '../domain/model/pago.model.js';
import { validarPago } from '../domain/validation/comprobante.validation.js';
import { citaDelPaciente } from '../../appointments/application/historial.service.js';
import { citaDto } from '../../appointments/domain/dto/cita.dto.js';
import { contextoDeMedico, tarifa } from '../../catalogs/application/catalogo.service.js';
import { AppError, badRequest, conflict } from '../../shared/domain/exception/errores.js';
import logger from '../../shared/infrastructure/logging/logger.js';

const reservaVencida = () => new AppError(410, 'Tu reserva venció. Elige un nuevo horario.', { code: 'RESERVA_VENCIDA' });

/** RF03 y RN-04: solo se paga una reserva PENDIENTE_PAGO cuyo plazo no venció. */
function verificarPendiente(cita, ahora) {
  const canceladaPorSistema = cita.estado === ESTADOS_CITA.CANCELADA && cita.canceladaPor === CANCELADA_POR.SISTEMA;
  const pendienteVencida = cita.estado === ESTADOS_CITA.PENDIENTE_PAGO && (!cita.expiraEn || cita.expiraEn <= ahora);
  if (canceladaPorSistema || pendienteVencida) throw reservaVencida();
  if (cita.estado !== ESTADOS_CITA.PENDIENTE_PAGO) throw conflict('Esta cita ya no espera un pago.');
}

/** RF03: guarda la constancia, crea el pago POR_VALIDAR y deja la cita PROGRAMADA en una sola escritura. */
export async function registrarPago(citaId, pacienteId, nroOperacion, archivo, ahora = new Date()) {
  const cita = await citaDelPaciente(citaId, pacienteId);
  verificarPendiente(cita, ahora);
  const { errors, firma, operacion } = validarPago(archivo, nroOperacion);
  if (Object.keys(errors).length) throw badRequest('Revisa los datos del pago.', { errors });

  // El monto es la tarifa del médico de la cita (RN-03). Se lee antes de guardar el archivo.
  const { medico } = await contextoDeMedico(cita.medicoId);
  const monto = tarifa(medico, cita.tipoCita).precio;
  const ruta = await almacenamiento.guardar(archivo.buffer, firma.ext);

  const actualizada = await citas.transicionar(
    cita._id,
    { estado: ESTADOS_CITA.PENDIENTE_PAGO, expiraEn: { $gt: ahora }, pago: { $exists: false } },
    {
      $set: {
        estado: ESTADOS_CITA.PROGRAMADA,
        activa: true,
        pago: {
          metodo: 'YAPE_SIMULADO',
          monto,
          nroOperacion: operacion,
          comprobanteRuta: ruta,
          comprobanteTipo: firma.tipo,
          estado: ESTADOS_PAGO.POR_VALIDAR,
          fechaPago: ahora,
        },
      },
    },
  );
  if (!actualizada) {
    // El job de vencimiento u otra petición ganó la carrera: no dejar el archivo huérfano.
    await almacenamiento.eliminar(ruta);
    verificarPendiente(await citas.buscarPorId(cita._id), ahora);
    throw conflict('Esta cita ya no espera un pago.');
  }
  logger.auditoria('CONSTANCIA', `cita=${actualizada.numero}`);
  return citaDto(actualizada);
}
