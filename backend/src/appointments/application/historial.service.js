import * as citas from '../infrastructure/persistence/cita.repository.js';
import * as usuarios from '../../users/infrastructure/persistence/usuario.repository.js';
import { ESTADOS_CITA } from '../domain/model/estados.js';
import { citaDto } from '../domain/dto/cita.dto.js';
import { preciosPorMedico } from '../../catalogs/application/catalogo.service.js';
import { forbidden, notFound } from '../../shared/domain/exception/errores.js';
import { paginar } from '../../shared/domain/dto/paginacion.js';

/** RF10: próxima cita (activa) + historial paginado, de la más reciente a la más antigua (P5). */
export async function historial(pacienteId, pagina) {
  if (!(await usuarios.buscarPaciente(pacienteId))) throw notFound('No se encontró el paciente.');
  const ahora = new Date();
  const precio = preciosPorMedico();
  const dto = async (c) => citaDto(c, { ahora, precioTarifa: await precio(c.medicoId, c.tipoCita) });

  const activa = await citas.activaDePaciente(pacienteId);
  const activaDto = activa ? await dto(activa) : null;
  // Una PENDIENTE_PAGO vencida que el job aún no canceló va al historial como "Vencida".
  const proxima = activaDto && (activa.estado === ESTADOS_CITA.PROGRAMADA || !activaDto.vencida) ? activaDto : null;
  const consulta = citas.historialDePaciente(pacienteId, proxima ? activa._id : null);
  const paginacion = paginar(pagina, await consulta.contar());
  const filas = paginacion.totalFilas ? await consulta.pagina(paginacion.inicio, paginacion.porPagina) : [];
  return { proxima, historial: await Promise.all(filas.map(dto)), paginacion };
}

/** Cita del paciente autenticado (P3, P4, P5); otra persona recibe 403 (RF12). */
export async function citaDelPaciente(citaId, pacienteId) {
  const cita = await citas.buscarPorId(citaId);
  if (!cita) throw notFound('No se encontró la cita.');
  if (String(cita.pacienteId) !== String(pacienteId)) throw forbidden('La cita no pertenece al paciente autenticado.');
  return cita;
}

export async function detalleParaPaciente(citaId, pacienteId) {
  const cita = await citaDelPaciente(citaId, pacienteId);
  return citaDto(cita, { precioTarifa: await preciosPorMedico()(cita.medicoId, cita.tipoCita) });
}
