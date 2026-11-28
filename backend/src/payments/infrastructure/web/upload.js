import multer from 'multer';

/** La constancia se recibe en memoria; PagoService valida tamaño (5 MB) y tipo real antes de guardarla (RNF06). */
export const uploadComprobante = multer({
  storage: multer.memoryStorage(),
  // Tope de seguridad más alto que el de negocio, para responder con el mensaje de RN-11.
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
}).single('comprobante');
