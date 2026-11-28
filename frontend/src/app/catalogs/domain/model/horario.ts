import { HorarioSemanal } from './catalogo';

const DIAS_CORTOS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

/** Horario semanal agrupado por tramo: ["Lun, Mié, Vie · 15:00–19:00", "Lun a Vie · 08:00–12:00"]. */
export function resumenHorario(horario: HorarioSemanal[]) {
  const tramos = new Map<string, number[]>();
  for (const t of horario) {
    const clave = `${t.horaInicio}–${t.horaFin}`;
    tramos.set(clave, [...(tramos.get(clave) ?? []), t.diaSemana]);
  }
  return [...tramos].map(([horas, dias]) => {
    const orden = [...new Set(dias)].sort();
    const consecutivos = orden.length > 2 && orden.every((d, i) => i === 0 || d === orden[i - 1] + 1);
    const texto = consecutivos ? `${DIAS_CORTOS[orden[0] - 1]} a ${DIAS_CORTOS[orden.at(-1)! - 1]}` : orden.map((d) => DIAS_CORTOS[d - 1]).join(', ');
    return `${texto} · ${horas}`;
  });
}

/** Tramos de atención de un día concreto. */
export const tramosDelDia = (horario: HorarioSemanal[], dia: number) => horario.filter((t) => t.diaSemana === dia);
