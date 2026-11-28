import { tipoReal, validarPago, TAMANO_MAXIMO } from '../../src/payments/domain/validation/comprobante.validation.js';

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
