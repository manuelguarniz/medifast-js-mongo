import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import env from '../../../shared/infrastructure/config/env.js';

/** Constancias en disco local (decisión D11, RNF06): nombre UUID y nunca se sirve nada fuera de UPLOADS_DIR. */
const carpeta = () => path.resolve(env.uploadsDir);

/** Guarda el archivo y devuelve su ruta relativa al proyecto (la que se guarda en la cita). */
export async function guardar(contenido, extension) {
  await fsp.mkdir(carpeta(), { recursive: true });
  const ruta = path.join(carpeta(), `${randomUUID()}${extension}`);
  await fsp.writeFile(ruta, contenido, { flag: 'wx' });
  return path.relative(process.cwd(), ruta).split(path.sep).join('/');
}

export async function eliminar(rutaRelativa) {
  await fsp.rm(path.resolve(rutaRelativa), { force: true });
}

/** Ruta absoluta si el archivo existe y está dentro de UPLOADS_DIR; si no, null. */
export function resolver(rutaRelativa) {
  const archivo = path.resolve(rutaRelativa);
  return archivo.startsWith(carpeta() + path.sep) && fs.existsSync(archivo) ? archivo : null;
}
