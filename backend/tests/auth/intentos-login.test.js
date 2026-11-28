import { crearIntentosLogin } from '../../src/auth/application/intentos-login.service.js';

describe('intentos de login (RNF03)', () => {
  test('bloquea al quinto fallo y libera tras 15 minutos', () => {
    let t = 0;
    const intentos = crearIntentosLogin({ ahora: () => t });
    for (let i = 0; i < 4; i++) intentos.registrarFallo('70000001');
    expect(intentos.estaBloqueado('70000001')).toBe(false);
    intentos.registrarFallo('70000001');
    expect(intentos.estaBloqueado('70000001')).toBe(true);
    t += 15 * 60_000;
    expect(intentos.estaBloqueado('70000001')).toBe(false);
  });
});
