import { Injectable } from '@angular/core';
import { NativeDateAdapter } from '@angular/material/core';

/**
 * Fechas escritas a mano en formato peruano: dd/mm/aaaa (también dd-mm-aaaa o dd.mm.aaaa). El NativeDateAdapter
 * usa Date.parse, que no entiende día/mes/año y deja el campo vacío.
 */
@Injectable()
export class FechaAdapter extends NativeDateAdapter {
  override parse(valor: unknown, formato?: object): Date | null {
    if (typeof valor === 'string') {
      const m = /^\s*(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})\s*$/.exec(valor);
      if (m) {
        const [dia, mes, anio] = [Number(m[1]), Number(m[2]), Number(m[3])];
        const fecha = new Date(anio, mes - 1, dia);
        const valida = fecha.getFullYear() === anio && fecha.getMonth() === mes - 1 && fecha.getDate() === dia;
        return valida ? fecha : this.invalid();
      }
    }
    return super.parse(valor, formato);
  }
}
