/** Usuario de la sesión que viaja al frontend (sin hash ni datos de contacto). */
export function usuarioSesionDto(usuario) {
  return {
    id: String(usuario._id),
    rol: usuario.rol,
    tipoDocumento: usuario.tipoDocumento,
    numeroDocumento: usuario.numeroDocumento,
    nombres: usuario.nombres,
    apellidos: usuario.apellidos,
    especialidad: usuario.perfilMedico?.especialidad,
  };
}
