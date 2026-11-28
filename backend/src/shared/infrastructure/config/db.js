import mongoose from 'mongoose';
import env from './env.js';
import logger from '../logging/logger.js';

/** Arma la URI de MongoDB Atlas a partir de DB_USER, DB_PASSWORD, DB_HOST y DB_NAME. */
export function mongoUri({ user, password, host, name } = env.db) {
  const faltantes = Object.entries({ DB_USER: user, DB_PASSWORD: password, DB_HOST: host, DB_NAME: name })
    .filter(([, valor]) => !valor)
    .map(([clave]) => clave);
  if (faltantes.length) {
    throw new Error(`Faltan variables de entorno: ${faltantes.join(', ')}`);
  }
  return `mongodb+srv://${encodeURIComponent(user)}:${encodeURIComponent(password)}@${host}/${name}?retryWrites=true&w=majority`;
}

export async function conectar() {
  mongoose.set('strictQuery', true);
  await mongoose.connect(mongoUri(), { autoIndex: false });
  logger.info(`MongoDB conectado (base ${env.db.name})`);
}

export async function desconectar() {
  await mongoose.disconnect();
}
