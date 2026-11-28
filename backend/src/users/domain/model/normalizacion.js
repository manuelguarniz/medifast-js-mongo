/** Formas canónicas para guardar y buscar datos de usuario (RF02, RF11, RN-12). */
export const normalizarDocumento = (doc) => String(doc ?? '').replace(/\s+/g, '').toUpperCase();
export const normalizarEspacios = (texto) => String(texto ?? '').trim().replace(/\s+/g, ' ');
export const normalizarCorreo = (correo) => String(correo ?? '').trim().toLowerCase();
