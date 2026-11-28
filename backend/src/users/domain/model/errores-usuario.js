import { conflict } from '../../../shared/domain/exception/errores.js';

/** Errores de negocio de usuarios (RN-12: documento y correo únicos). */
export const documentoDuplicado = () =>
  conflict('Ya existe una cuenta con ese número de documento.', {
    errors: { numeroDocumento: 'Ya existe una cuenta con ese número de documento.' },
  });

export const correoDuplicado = () =>
  conflict('Ese correo ya está registrado.', { errors: { correo: 'Ese correo ya está registrado.' } });

/** Traduce un E11000 de los índices únicos de `usuarios` al error de negocio correspondiente. */
export function traducirDuplicado(error) {
  if (error?.code !== 11000) return error;
  const clave = Object.keys(error.keyPattern ?? {})[0] ?? '';
  if (clave === 'numeroDocumento') return documentoDuplicado();
  if (clave === 'perfilPaciente.correo') return correoDuplicado();
  return error;
}
