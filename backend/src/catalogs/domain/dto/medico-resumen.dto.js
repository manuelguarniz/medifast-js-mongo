/** Médico para elegirlo en P2: datos profesionales, horario semanal y tarifas (sin datos de cuenta). */
export function medicoResumenDto(medico) {
  const p = medico.perfilMedico;
  return {
    id: String(medico._id),
    nombres: medico.nombres,
    apellidos: medico.apellidos,
    especialidad: p.especialidad,
    cmp: p.cmp,
    tarifas: p.tarifas.map(({ tipoCita, duracionMin, precio }) => ({ tipoCita, duracionMin, precio })),
    horarioSemanal: p.horarioSemanal.map(({ diaSemana, horaInicio, horaFin }) => ({ diaSemana, horaInicio, horaFin })),
  };
}
