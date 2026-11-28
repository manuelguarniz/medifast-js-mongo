import { bloquesDelDia, bloquesNecesarios, buscarInicios, estaBloqueado, marcarBloques, seleccionarConsecutivos } from '../src/services/disponibilidad.js';

const horario = [1, 2, 3, 4, 5, 6].map((d) => ({ diaSemana: d, horaInicio: '09:00', horaFin: '13:00' }));

describe('disponibilidad (RF05, RN-01, RN-08)', () => {
  test('genera 8 bloques de 30 min un lunes de 09:00 a 13:00', () => {
    const bloques = bloquesDelDia(horario, '2026-11-30', 30);
    expect(bloques).toHaveLength(8);
    expect(bloques[0]).toEqual({ horaInicio: '09:00', horaFin: '09:30' });
    expect(bloques.at(-1)).toEqual({ horaInicio: '12:30', horaFin: '13:00' });
  });

  test('no hay bloques el domingo', () => {
    expect(bloquesDelDia(horario, '2026-11-29', 30)).toEqual([]);
  });

  test('un paciente nuevo (2 bloques) solo ve inicios con 2 bloques libres consecutivos', () => {
    const bloques = marcarBloques(bloquesDelDia(horario, '2026-11-30', 30), '2026-11-30', [], ['09:00', '11:00', '11:30']);
    const libres = bloques.filter((b) => b.libre);
    expect(buscarInicios(libres, 2).map((i) => i.horaInicio)).toEqual(['09:30', '10:00', '12:00']);
    expect(buscarInicios(libres, 1).map((i) => i.horaInicio)).toEqual(['09:30', '10:00', '10:30', '12:00', '12:30']);
  });

  test('no une bloques separados por uno ocupado', () => {
    const libres = [
      { horaInicio: '10:30', horaFin: '11:00' },
      { horaInicio: '12:00', horaFin: '12:30' },
    ];
    expect(seleccionarConsecutivos(libres, 0, 2)).toEqual([]);
  });

  test('bloqueo de día completo y de un tramo', () => {
    expect(estaBloqueado({ horaInicio: '09:00', horaFin: '09:30' }, '2026-12-25', [{ fecha: '2026-12-25' }])).toBe(true);
    const tramo = [{ fecha: '2026-12-01', horaInicio: '10:00', horaFin: '11:00' }];
    expect(estaBloqueado({ horaInicio: '10:30', horaFin: '11:00' }, '2026-12-01', tramo)).toBe(true);
    expect(estaBloqueado({ horaInicio: '11:00', horaFin: '11:30' }, '2026-12-01', tramo)).toBe(false);
  });

  test('bloques necesarios redondea hacia arriba', () => {
    expect(bloquesNecesarios(60, 30)).toBe(2);
    expect(bloquesNecesarios(30, 30)).toBe(1);
    expect(bloquesNecesarios(45, 30)).toBe(2);
    expect(() => bloquesNecesarios(0, 30)).toThrow();
  });
});
