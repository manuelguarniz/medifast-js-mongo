import mongoose from 'mongoose';
import env from './shared/infrastructure/config/env.js';
import { conectar } from './shared/infrastructure/config/db.js';
import { crearApp } from './app.js';
import { iniciarJobVencimiento } from './appointments/infrastructure/scheduling/vencimiento-reservas.job.js';
import logger from './shared/infrastructure/logging/logger.js';
import './users/domain/model/usuario.model.js';
import './catalogs/domain/model/consultorio.model.js';
import './appointments/domain/model/cita.model.js';
import './shared/infrastructure/persistence/contador.repository.js';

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
