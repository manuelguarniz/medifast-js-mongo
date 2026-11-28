/** RN-11: la constancia es JPG, PNG o PDF de hasta 5 MB; el n.º de operación es opcional y solo admite dígitos. */
export const TIPOS_COMPROBANTE = ['image/jpeg', 'image/png', 'application/pdf'];
export const TAMANO_MAXIMO = 5 * 1024 * 1024;

export function validarComprobante(archivo: File | null): string | null {
  if (!archivo) return 'Adjunta la constancia de pago.';
  if (!TIPOS_COMPROBANTE.includes(archivo.type)) return 'Formato no permitido. Usa JPG, PNG o PDF.';
  if (archivo.size > TAMANO_MAXIMO) return 'El archivo supera los 5 MB.';
  return null;
}

export function validarNroOperacion(nro: string): string | null {
  return nro && !/^\d+$/.test(nro) ? 'Ingresa solo números.' : null;
}
