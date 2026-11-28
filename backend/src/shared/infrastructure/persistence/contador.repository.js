import mongoose from 'mongoose';

/** Secuencias correlativas (p. ej. el N.º de cita, decisión D9). */
const contadorSchema = new mongoose.Schema({ _id: String, valor: { type: Number, default: 0 } }, { collection: 'contadores', versionKey: false });

const Contador = mongoose.model('Contador', contadorSchema);

export async function siguiente(nombre) {
  const { valor } = await Contador.findOneAndUpdate({ _id: nombre }, { $inc: { valor: 1 } }, { new: true, upsert: true });
  return valor;
}

export default Contador;
