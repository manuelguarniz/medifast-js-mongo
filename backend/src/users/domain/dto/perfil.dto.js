/** Perfil del paciente para "Mi perfil" (RF11); el documento se muestra pero no se edita (RN-12). */
export function perfilDto(usuario) {
  return {
    tipoDocumento: usuario.tipoDocumento,
    numeroDocumento: usuario.numeroDocumento,
    nombres: usuario.nombres,
    apellidos: usuario.apellidos,
    fechaNacimiento: usuario.perfilPaciente.fechaNacimiento.toISOString().slice(0, 10),
    celular: usuario.perfilPaciente.celular,
    correo: usuario.perfilPaciente.correo,
  };
}
