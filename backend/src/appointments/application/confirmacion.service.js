import { citaDelPaciente } from './historial.service.js';
import { info } from '../../catalogs/application/catalogo.service.js';
import { confirmacionPdf } from '../infrastructure/pdf/confirmacion.pdf.js';
import { numeroCita } from '../domain/model/etiquetas.js';

/** RF15: confirmación de la cita en PDF, solo para el paciente dueño. */
export async function generarConfirmacion(citaId, pacienteId) {
  const cita = await citaDelPaciente(citaId, pacienteId);
  const { consultorio } = await info();
  return {
    contenido: await confirmacionPdf(cita, { consultorio: `Consultorio ${consultorio.nombre}` }),
    nombre: `confirmacion-${numeroCita(cita.numero)}.pdf`,
  };
}
