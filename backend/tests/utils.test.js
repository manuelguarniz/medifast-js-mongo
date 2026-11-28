import { diaSemana, esFechaValida, fechaLima, instante, lunesDe, mesDe, sumarDias } from '../src/utils/fechas.js';
import { paginar } from '../src/utils/paginacion.js';
import { enmascarar } from '../src/utils/enmascarar.js';
import { crearIntentosLogin } from '../src/services/intentosLogin.js';
import { tipoReal, validarPago, TAMANO_MAXIMO } from '../src/services/pago.service.js';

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

describe('intentos de login (RNF03)', () => {
  test('bloquea al quinto fallo y libera tras 15 minutos', () => {
    let t = 0;
    const intentos = crearIntentosLogin({ ahora: () => t });
    for (let i = 0; i < 4; i++) intentos.registrarFallo('70000001');
    expect(intentos.estaBloqueado('70000001')).toBe(false);
    intentos.registrarFallo('70000001');
    expect(intentos.estaBloqueado('70000001')).toBe(true);
    t += 15 * 60_000;
    expect(intentos.estaBloqueado('70000001')).toBe(false);
  });
});

describe('constancia de pago (RN-11, RNF06)', () => {
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]);
  test('detecta el tipo por la firma real', () => {
    expect(tipoReal(png).tipo).toBe('image/png');
    expect(tipoReal(Buffer.from('%PDF-1.7')).tipo).toBe('application/pdf');
    expect(tipoReal(Buffer.from([0xff, 0xd8, 0xff, 0xe0])).tipo).toBe('image/jpeg');
    expect(tipoReal(Buffer.from('GIF89a'))).toBeNull();
  });
  test('valida obligatoriedad, tamaño y n.º de operación', () => {
    expect(validarPago(undefined, '').errors).toEqual({ comprobante: 'Adjunta la constancia de pago.' });
    expect(validarPago({ buffer: png, size: TAMANO_MAXIMO + 1 }, '').errors.comprobante).toBe('El archivo supera los 5 MB.');
    expect(validarPago({ buffer: png, size: 9 }, '12a').errors).toEqual({ nroOperacion: 'Ingresa solo números.' });
    expect(validarPago({ buffer: png, size: 9 }, ' 123 ')).toMatchObject({ errors: {}, operacion: '123' });
  });
});
