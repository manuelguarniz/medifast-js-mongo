import { enmascarar } from './enmascarar.js';

/** Logger mínimo con nivel y marca de tiempo; enmascara documentos antes de escribir (RNF07). */
function escribir(nivel, mensaje, extra) {
  const linea = `${new Date().toISOString()} ${nivel.padEnd(5)} ${enmascarar(String(mensaje))}`;
  const salida = nivel === 'ERROR' ? console.error : console.log;
  if (extra !== undefined) salida(linea, extra);
  else salida(linea);
}

const logger = {
  info: (m, e) => escribir('INFO', m, e),
  warn: (m, e) => escribir('WARN', m, e),
  error: (m, e) => escribir('ERROR', m, e),
  /** Eventos de auditoría: login, logout, reserva, constancia, validación, rechazo, cancelación (RNF13). */
  auditoria: (evento, detalle = '') => escribir('AUDIT', `${evento} ${detalle}`.trim()),
};

export default logger;
