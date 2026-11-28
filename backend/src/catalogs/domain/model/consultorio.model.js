import mongoose from 'mongoose';

/** Parámetros del consultorio (RN-04, RN-06, RN-08). */
const consultorioSchema = new mongoose.Schema(
  {
    nombre: { type: String, required: true, trim: true, maxlength: 100 },
    direccion: { type: String, trim: true, maxlength: 200 },
    telefono: { type: String, trim: true, maxlength: 20 },
    diasAnticipacionMin: { type: Number, required: true, default: 1, min: 0 },
    diasAnticipacionMax: { type: Number, required: true, default: 30, min: 0 },
    minutosBloque: { type: Number, required: true, default: 30, min: 1 },
    minutosApartado: { type: Number, required: true, default: 15, min: 1 },
    activo: { type: Boolean, default: true },
  },
  { timestamps: true, collection: 'consultorios' },
);

consultorioSchema.index({ nombre: 1 }, { unique: true });

consultorioSchema.pre('validate', function validarRango(next) {
  if (this.diasAnticipacionMax < this.diasAnticipacionMin) {
    this.invalidate('diasAnticipacionMax', 'Debe ser mayor o igual que diasAnticipacionMin.');
  }
  next();
});

export default mongoose.model('Consultorio', consultorioSchema);
