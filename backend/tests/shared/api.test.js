import request from 'supertest';
import { crearApp } from '../../src/app.js';
import { firmarToken } from '../../src/auth/infrastructure/security/jwt.service.js';

const app = crearApp();
const tokenPaciente = firmarToken({ _id: '6b0a35373e167f51a3b8baff', rol: 'PACIENTE', numeroDocumento: '70000001' });

describe('API: validación, JWT y roles (sin base de datos)', () => {
  test('GET /api/health', async () => {
    await request(app).get('/api/health').expect(200, { status: 'ok' });
  });

  test('login sin datos → 400 con errores por campo', async () => {
    const res = await request(app).post('/api/auth/login').send({}).expect(400);
    expect(res.body.errors).toMatchObject({ numeroDocumento: 'Ingresa tu número de documento.', contrasena: 'Ingresa tu contraseña.' });
  });

  test('registro con datos inválidos → 400 con los mensajes de RF02', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ tipoDocumento: 'DNI', numeroDocumento: '123', celular: '812345678', correo: 'x', contrasena: 'corta', confirmacion: 'otra', fechaNacimiento: '2999-01-01' })
      .expect(400);
    expect(res.body.errors).toMatchObject({
      numeroDocumento: 'El DNI debe tener 8 dígitos.',
      celular: 'Ingresa 9 dígitos que empiecen con 9.',
      correo: 'Ingresa un correo válido.',
      contrasena: 'La contraseña debe tener al menos 8 caracteres.',
      confirmacion: 'Las contraseñas no coinciden.',
      fechaNacimiento: 'Ingresa una fecha de nacimiento anterior a hoy.',
    });
  });

  test('ruta protegida sin token → 401', async () => {
    await request(app).get('/api/citas').expect(401);
  });

  test('token inválido → 401', async () => {
    await request(app).get('/api/citas').set('Authorization', 'Bearer abc').expect(401);
  });

  test('paciente en ruta de médico → 403', async () => {
    await request(app).get('/api/medico/agenda').set('Authorization', `Bearer ${tokenPaciente}`).expect(403);
  });

  test('reservar sin médico, fecha ni hora → 400', async () => {
    const res = await request(app).post('/api/citas').set('Authorization', `Bearer ${tokenPaciente}`).send({}).expect(400);
    expect(res.body.errors).toEqual({ medicoId: 'Selecciona un médico.', fecha: 'Selecciona una fecha.', horaInicio: 'Selecciona un horario.' });
  });

  test('disponibilidad exige un médico válido → 400', async () => {
    const res = await request(app).get('/api/paciente/disponibilidad?medicoId=abc').set('Authorization', `Bearer ${tokenPaciente}`).expect(400);
    expect(res.body.errors).toEqual({ medicoId: 'Selecciona un médico.' });
  });

  test('catálogo de especialidades y médicos exige sesión → 401', async () => {
    await request(app).get('/api/especialidades').expect(401);
    await request(app).get('/api/medicos?especialidad=Cardiología').expect(401);
  });

  test('ruta inexistente → 404 JSON', async () => {
    const res = await request(app).get('/api/no-existe').expect(404);
    expect(res.body.message).toMatch(/No existe la ruta/);
  });
});
