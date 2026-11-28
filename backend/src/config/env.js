import 'dotenv/config';

/** Configuración leída de variables de entorno; las del sistema tienen prioridad sobre backend/.env. */
const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT ?? 3000),
  db: {
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    host: process.env.DB_HOST,
    name: process.env.DB_NAME,
  },
  jwtSecret: process.env.JWT_SECRET ?? 'medifast-dev-secret-cambiar',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '30m',
  corsOrigin: (process.env.CORS_ORIGIN ?? 'http://localhost:4200').split(',').map((o) => o.trim()),
  uploadsDir: process.env.UPLOADS_DIR ?? 'uploads/comprobantes',
  yapeNumero: process.env.YAPE_NUMERO ?? '999 888 777',
};

if (env.nodeEnv === 'production' && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET es obligatorio en producción.');
}

export default env;
