/**
 * Intentos fallidos de login por documento en memoria; el contador expira 15 min después del último fallo y bloquea
 * al quinto (RNF03). Igual que la caché Guava de medifast: no sobrevive a un reinicio ni se comparte entre instancias.
 */
export const MAX_INTENTOS = 5;
export const MINUTOS_BLOQUEO = 15;

export function crearIntentosLogin({ ahora = () => Date.now() } = {}) {
  const intentos = new Map();
  const vigente = (doc) => {
    const registro = intentos.get(doc);
    if (registro && registro.expira <= ahora()) {
      intentos.delete(doc);
      return undefined;
    }
    return registro;
  };
  return {
    registrarFallo(doc) {
      const registro = vigente(doc);
      intentos.set(doc, { cantidad: (registro?.cantidad ?? 0) + 1, expira: ahora() + MINUTOS_BLOQUEO * 60_000 });
    },
    estaBloqueado(doc) {
      return (vigente(doc)?.cantidad ?? 0) >= MAX_INTENTOS;
    },
    reiniciar(doc) {
      intentos.delete(doc);
    },
  };
}

export default crearIntentosLogin();
