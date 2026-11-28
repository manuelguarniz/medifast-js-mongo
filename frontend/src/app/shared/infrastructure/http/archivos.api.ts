import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { parametros, Parametros } from './http';

/** Descarga archivos protegidos (PDF, Excel, constancias) con el token del interceptor y los guarda o abre. */
@Injectable({ providedIn: 'root' })
export class ArchivosApi {
  private readonly http = inject(HttpClient);

  async descargar(url: string, params: Parametros = {}, abrir = false) {
    const res: HttpResponse<Blob> = await firstValueFrom(
      this.http.get(url, { params: parametros(params), responseType: 'blob', observe: 'response' }),
    );
    const nombre = /filename="?([^";]+)"?/.exec(res.headers.get('content-disposition') ?? '')?.[1] ?? 'archivo';
    const enlace = URL.createObjectURL(res.body!);
    if (abrir) window.open(enlace, '_blank', 'noopener');
    else Object.assign(document.createElement('a'), { href: enlace, download: nombre }).click();
    setTimeout(() => URL.revokeObjectURL(enlace), 60_000);
  }
}
