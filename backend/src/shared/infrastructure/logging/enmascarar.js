/**
 * Enmascara números de documento (8 a 12 caracteres alfanuméricos con al menos 8 dígitos seguidos o un CE)
 * dejando visibles los 3 últimos: 70000001 → *****001 (RNF07).
 */
export function enmascararDocumento(documento) {
  if (!documento) return documento;
  const texto = String(documento);
  if (texto.length <= 3) return '*'.repeat(texto.length);
  return '*'.repeat(texto.length - 3) + texto.slice(-3);
}

export function enmascarar(texto) {
  return texto.replace(/\b(?=[0-9A-Z]{8,12}\b)(?=[A-Z]*\d)[0-9A-Z]{8,12}\b/g, (m) => enmascararDocumento(m));
}
