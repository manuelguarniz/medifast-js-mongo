import { diaSemana, horaAMinutos, minutosAHora, sumarDias } from '../../../shared/domain/model/fechas.js';

/**
 * Funciones puras de disponibilidad (RF05, RN-01, RN-08). Reemplazan las tablas `horario` y `cita_horario`:
 * los bloques no se guardan, se derivan del horario semanal del médico (decisión D3).
 */

/** Bloques de `minutosBloque` de una fecha según el horario semanal, ordenados por hora. */
export function bloquesDelDia(horarioSemanal, fecha, minutosBloque) {
  if (!(minutosBloque > 0)) throw new Error('La duración del bloque debe ser positiva.');
  const dia = diaSemana(fecha);
  const vistos = new Set();
  const bloques = [];
  for (const tramo of horarioSemanal.filter((t) => t.diaSemana === dia)) {
    const fin = horaAMinutos(tramo.horaFin);
    for (let inicio = horaAMinutos(tramo.horaInicio); inicio + minutosBloque <= fin; inicio += minutosBloque) {
      const horaInicio = minutosAHora(inicio);
      if (vistos.has(horaInicio)) continue;
      vistos.add(horaInicio);
      bloques.push({ horaInicio, horaFin: minutosAHora(inicio + minutosBloque) });
    }
  }
  return bloques.sort((a, b) => a.horaInicio.localeCompare(b.horaInicio));
}

/** true si algún bloqueo de la fecha cubre el bloque (un bloqueo sin horas cubre todo el día). */
export function estaBloqueado(bloque, fecha, bloqueos = []) {
  return bloqueos.some(
    (b) =>
      b.fecha === fecha &&
      (!b.horaInicio || !b.horaFin || (b.horaInicio < bloque.horaFin && bloque.horaInicio < b.horaFin)),
  );
}

/** Marca cada bloque como libre, ocupado (cita activa) o bloqueado. */
export function marcarBloques(bloques, fecha, bloqueos, horasOcupadas) {
  const ocupadas = new Set(horasOcupadas);
  return bloques.map((b) => {
    const bloqueado = estaBloqueado(b, fecha, bloqueos);
    const ocupado = ocupadas.has(b.horaInicio);
    return { ...b, bloqueado, ocupado, libre: !bloqueado && !ocupado };
  });
}

/** Cantidad de bloques que necesita una cita (60 min / 30 = 2). */
export function bloquesNecesarios(duracionMin, minutosBloque) {
  if (!(duracionMin > 0) || !(minutosBloque > 0)) throw new Error('La duración de la tarifa y del bloque debe ser positiva.');
  return Math.ceil(duracionMin / minutosBloque);
}

/** `cantidad` bloques libres consecutivos desde `indice`, o [] si no los hay (RN-08: dentro de un tramo continuo). */
export function seleccionarConsecutivos(libres, indice, cantidad) {
  if (cantidad <= 0 || indice < 0 || indice + cantidad > libres.length) return [];
  const seleccion = [];
  for (let i = indice; i < indice + cantidad; i++) {
    if (i > indice && libres[i - 1].horaFin !== libres[i].horaInicio) return [];
    seleccion.push(libres[i]);
  }
  return seleccion;
}

/** Horas de inicio posibles para una cita de `cantidad` bloques. */
export function buscarInicios(libres, cantidad) {
  const inicios = [];
  for (let i = 0; i + cantidad <= libres.length; i++) {
    const seleccion = seleccionarConsecutivos(libres, i, cantidad);
    if (seleccion.length) inicios.push({ horaInicio: seleccion[0].horaInicio, horaFin: seleccion.at(-1).horaFin });
  }
  return inicios;
}

/** RN-06: rango de fechas reservables (por defecto, desde mañana hasta dentro de 30 días). */
export function rangoReserva(consultorio, hoy) {
  return {
    fechaMin: sumarDias(hoy, consultorio.diasAnticipacionMin),
    fechaMax: sumarDias(hoy, consultorio.diasAnticipacionMax),
  };
}

/** Días de la semana con atención y fechas bloqueadas todo el día, para el calendario de P2. */
export function calendario(perfilMedico) {
  return {
    diasAtencion: [...new Set(perfilMedico.horarioSemanal.map((t) => t.diaSemana))].sort(),
    fechasBloqueadas: perfilMedico.bloqueos.filter((b) => !b.horaInicio || !b.horaFin).map((b) => b.fecha),
  };
}

/** Primera fecha del rango en que el médico atiende y no está bloqueado todo el día; si no hay, fechaMin. */
export function primerDiaDeAtencion(perfilMedico, fechaMin, fechaMax) {
  const { diasAtencion, fechasBloqueadas } = calendario(perfilMedico);
  for (let f = fechaMin; f <= fechaMax; f = sumarDias(f, 1)) {
    if (diasAtencion.includes(diaSemana(f)) && !fechasBloqueadas.includes(f)) return f;
  }
  return fechaMin;
}
