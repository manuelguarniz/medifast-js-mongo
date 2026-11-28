export type Rol = 'PACIENTE' | 'MEDICO';
export type TipoDocumento = 'DNI' | 'CE';

/** Usuario de la sesión (backend: auth/domain/dto/usuario-sesion.dto.js). */
export interface Usuario {
  id: string;
  rol: Rol;
  tipoDocumento: TipoDocumento;
  numeroDocumento: string;
  nombres: string;
  apellidos: string;
  especialidad?: string;
}

/** Sesión: JWT + usuario. */
export interface Sesion {
  token: string;
  usuario: Usuario;
}

/** Pantalla principal de cada rol (RF07): P2 o P7. */
export const inicioDelRol = (rol: Rol | undefined) =>
  rol === 'MEDICO' ? '/medico/agenda' : rol === 'PACIENTE' ? '/paciente/reservar' : '/login';
