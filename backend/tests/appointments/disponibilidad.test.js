import {
  bloquesDelDia,
  bloquesNecesarios,
  buscarInicios,
  calendario,
  estaBloqueado,
  marcarBloques,
  primerDiaDeAtencion,
  rangoReserva,
  seleccionarConsecutivos,
} from '../../src/appointments/domain/model/disponibilidad.js';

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

describe('calendario de reserva (RN-06, RN-08)', () => {
  const perfil = {
    horarioSemanal: [1, 3, 5].map((d) => ({ diaSemana: d, horaInicio: '15:00', horaFin: '19:00' })),
    bloqueos: [{ fecha: '2026-11-30' }, { fecha: '2026-12-02', horaInicio: '15:00', horaFin: '16:00' }],
  };

  test('rango reservable: desde mañana hasta 30 días', () => {
    expect(rangoReserva({ diasAnticipacionMin: 1, diasAnticipacionMax: 30 }, '2026-11-27')).toEqual({ fechaMin: '2026-11-28', fechaMax: '2026-12-27' });
  });

  test('días de atención y fechas bloqueadas todo el día (no los tramos)', () => {
    expect(calendario(perfil)).toEqual({ diasAtencion: [1, 3, 5], fechasBloqueadas: ['2026-11-30'] });
  });

  test('primer día de atención salta fines de semana y días bloqueados', () => {
    // 28 = sábado, 30 = lunes bloqueado → miércoles 2 de diciembre
    expect(primerDiaDeAtencion(perfil, '2026-11-28', '2026-12-27')).toBe('2026-12-02');
  });
});
