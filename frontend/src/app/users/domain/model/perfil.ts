import { TipoDocumento } from '../../../auth/domain/model/usuario';

/** Perfil del paciente (RF11); el documento se muestra pero no se edita (RN-12). */
export interface Perfil {
  tipoDocumento: TipoDocumento;
  numeroDocumento: string;
  nombres: string;
  apellidos: string;
  fechaNacimiento: string;
  celular: string;
  correo: string;
}

export interface CambioContrasena {
  actual: string;
  nueva: string;
  confirmacion: string;
}
