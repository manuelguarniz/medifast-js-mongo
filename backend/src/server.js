import mongoose from 'mongoose';
import env from './config/env.js';
import { conectar } from './config/db.js';
import { crearApp } from './app.js';
import { iniciarJobVencimiento } from './jobs/vencimientoReservas.js';
import logger from './utils/logger.js';
import './models/Usuario.js';
import './models/Consultorio.js';
import './models/Cita.js';
import './models/Contador.js';

async function main() {
  await conectar();
  // Crea los índices declarados en los esquemas (RN-01, RN-09, RN-12 y los de rendimiento).
  await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));
  iniciarJobVencimiento();
  crearApp().listen(env.port, () => logger.info(`API MEDIFAST en http://localhost:${env.port}/api`));
}

main().catch((error) => {
  logger.error(`No se pudo iniciar el servidor: ${error.message}`);
  process.exit(1);
});
