import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/** RF02: DNI de 8 dígitos; CE de 9 a 12 letras o números (depende del control tipoDocumento hermano). */
export const documentoValido: ValidatorFn = (grupo: AbstractControl): ValidationErrors | null => {
  const tipo = grupo.get('tipoDocumento')?.value;
  const control = grupo.get('numeroDocumento');
  const doc = String(control?.value ?? '').replace(/\s+/g, '').toUpperCase();
  if (!control || !doc) return null;
  const ok = tipo === 'DNI' ? /^\d{8}$/.test(doc) : /^[0-9A-Z]{9,12}$/.test(doc);
  const errores = { ...(control.errors ?? {}) };
  if (ok) delete errores['documento'];
  else errores['documento'] = true;
  control.setErrors(Object.keys(errores).length ? errores : null);
  return null;
};

export const coinciden = (campo: string, confirmacion: string): ValidatorFn => (grupo) => {
  const c = grupo.get(confirmacion);
  if (!c) return null;
  const errores = { ...(c.errors ?? {}) };
  if (c.value && c.value !== grupo.get(campo)?.value) errores['noCoinciden'] = true;
  else delete errores['noCoinciden'];
  c.setErrors(Object.keys(errores).length ? errores : null);
  return null;
};

export const fechaPasada: ValidatorFn = (c) => {
  if (!c.value) return null;
  const d = c.value instanceof Date ? c.value : new Date(c.value);
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  return d < hoy ? null : { pasada: true };
};

export const CELULAR = /^9\d{8}$/;
export const CORREO = /^[^@\s]+@[^@\s]+\.[^@\s.]+$/;
