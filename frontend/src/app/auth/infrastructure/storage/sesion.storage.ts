import { Sesion } from '../../domain/model/usuario';

const CLAVE = 'medifast.sesion';

/** Sesión en sessionStorage: se pierde al cerrar la pestaña, como la sesión HTTP de medifast. */
export const sesionStorage = {
  /** Sesión guardada si su token aún no venció. */
  leer(): Sesion | null {
    try {
      const sesion = JSON.parse(sessionStorage.getItem(CLAVE) ?? 'null') as Sesion | null;
      if (!sesion) return null;
      const { exp } = JSON.parse(atob(sesion.token.split('.')[1]));
      return exp * 1000 > Date.now() ? sesion : null;
    } catch {
      return null;
    }
  },
  guardar(sesion: Sesion) {
    sessionStorage.setItem(CLAVE, JSON.stringify(sesion));
  },
  borrar() {
    sessionStorage.removeItem(CLAVE);
  },
};
