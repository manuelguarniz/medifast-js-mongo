import Consultorio from '../../domain/model/consultorio.model.js';

/** Acceso a la colección `consultorios`. */
export const buscarPorId = (id) => Consultorio.findById(id);
