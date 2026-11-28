import { diaSemana, esFechaValida, fechaLima, instante, lunesDe, mesDe, sumarDias } from '../../src/shared/domain/model/fechas.js';
import { paginar } from '../../src/shared/domain/dto/paginacion.js';
import { enmascarar } from '../../src/shared/infrastructure/logging/enmascarar.js';

describe('fechas en America/Lima', () => {
  test('fecha de Lima de un instante UTC de madrugada es el día anterior', () => {
    expect(fechaLima(new Date('2026-11-28T03:00:00Z'))).toBe('2026-11-27');
  });
  test('instante convierte hora de Lima a UTC', () => {
    expect(instante('2026-11-30', '09:00').toISOString()).toBe('2026-11-30T14:00:00.000Z');
  });
  test('día de la semana ISO, lunes, suma de días y mes', () => {
    expect(diaSemana('2026-11-29')).toBe(7);
    expect(lunesDe('2026-11-29')).toBe('2026-11-23');
    expect(sumarDias('2026-12-31', 1)).toBe('2027-01-01');
    expect(mesDe('2028-02-10')).toEqual({ desde: '2028-02-01', hasta: '2028-02-29' });
  });
  test('valida fechas reales', () => {
    expect(esFechaValida('2026-02-30')).toBe(false);
    expect(esFechaValida('2026-02-28')).toBe(true);
    expect(esFechaValida('28/02/2026')).toBe(false);
  });
});

describe('paginación', () => {
  test('ajusta páginas fuera de rango y arma la barra con huecos', () => {
    const p = paginar('99', 95);
    expect(p.actual).toBe(10);
    expect(p.paginas).toEqual([1, null, 9, 10]);
    expect(paginar('abc', 0)).toMatchObject({ actual: 1, totalPaginas: 1, inicio: 0, fin: 0 });
  });
});

describe('enmascarado de logs (RNF07)', () => {
  test('oculta documentos y deja los 3 últimos', () => {
    expect(enmascarar('LOGIN documento=70000001')).toBe('LOGIN documento=*****001');
    expect(enmascarar('documento=001000026')).toBe('documento=******026');
  });
});
