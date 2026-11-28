import mongoose from 'mongoose';
import Usuario from '../../src/users/domain/model/usuario.model.js';

const base = { tipoDocumento: 'DNI', numeroDocumento: '70000001', passwordHash: 'x', nombres: 'Lucía', apellidos: 'Ramírez' };
const perfilPaciente = { fechaNacimiento: new Date('1985-03-12'), celular: '987000001', correo: 'lucia@correo.test' };
const perfilMedico = { consultorioId: new mongoose.Types.ObjectId(), cmp: '000001', especialidad: 'Medicina Interna' };

/** validate() ejecuta los hooks pre('validate') igual que save(); validateSync() no los ejecuta. */
const errores = async (datos) => {
  try {
    await new Usuario(datos).validate();
    return [];
  } catch (error) {
    return Object.keys(error.errors ?? {});
  }
};

describe('Usuario: un perfil por rol (perfilPaciente / perfilMedico)', () => {
  test('paciente válido con perfilPaciente', async () => {
    expect(await errores({ ...base, rol: 'PACIENTE', perfilPaciente })).toEqual([]);
  });
  test('médico válido con perfilMedico', async () => {
    expect(await errores({ ...base, numeroDocumento: '10000001', rol: 'MEDICO', perfilMedico })).toEqual([]);
  });
  test('cada rol exige su perfil', async () => {
    expect(await errores({ ...base, rol: 'PACIENTE' })).toContain('perfilPaciente');
    expect(await errores({ ...base, rol: 'MEDICO' })).toContain('perfilMedico');
  });
  test('un usuario no mezcla perfiles', async () => {
    expect(await errores({ ...base, rol: 'PACIENTE', perfilPaciente, perfilMedico })).toContain('perfilMedico');
    expect(await errores({ ...base, rol: 'MEDICO', perfilMedico, perfilPaciente })).toContain('perfilPaciente');
  });
  test('valida el celular dentro de perfilPaciente', async () => {
    expect(await errores({ ...base, rol: 'PACIENTE', perfilPaciente: { ...perfilPaciente, celular: '123' } })).toContain('perfilPaciente.celular');
  });
});
