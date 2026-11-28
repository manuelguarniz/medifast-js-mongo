/** RN-11 y RNF06: reglas de la constancia de pago y del n.º de operación. */
export const TAMANO_MAXIMO = 5 * 1024 * 1024;

const FIRMAS = [
  { tipo: 'image/jpeg', ext: '.jpg', bytes: [0xff, 0xd8, 0xff] },
  { tipo: 'image/png', ext: '.png', bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
  { tipo: 'application/pdf', ext: '.pdf', bytes: [0x25, 0x50, 0x44, 0x46, 0x2d] },
];

/** El tipo se decide por los primeros bytes, no por lo que declara el navegador. */
export function tipoReal(buffer) {
  return FIRMAS.find((f) => buffer?.length >= f.bytes.length && f.bytes.every((b, i) => buffer[i] === b)) ?? null;
}

/** Constancia obligatoria, hasta 5 MB, JPG/PNG/PDF; n.º de operación opcional, solo dígitos, hasta 30. */
export function validarPago(archivo, nroOperacion) {
  const errors = {};
  let firma = null;
  if (!archivo?.buffer?.length) errors.comprobante = 'Adjunta la constancia de pago.';
  else if (archivo.size > TAMANO_MAXIMO) errors.comprobante = 'El archivo supera los 5 MB.';
  else {
    firma = tipoReal(archivo.buffer);
    if (!firma) errors.comprobante = 'Formato no permitido. Usa JPG, PNG o PDF.';
  }
  const operacion = String(nroOperacion ?? '').trim() || null;
  if (operacion && !/^\d+$/.test(operacion)) errors.nroOperacion = 'Ingresa solo números.';
  else if (operacion && operacion.length > 30) errors.nroOperacion = 'El n.º de operación no puede superar los 30 dígitos.';
  return { errors, firma, operacion };
}
