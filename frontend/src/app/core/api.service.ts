import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Agenda, Cita, DetalleCita, Disponibilidad, Especialidad, InfoConsultorio, MedicoResumen, Paginacion, Perfil, ReporteCitas, ReportePagos } from './models';

const parametros = (p: Record<string, string | number | null | undefined>) =>
  new HttpParams({ fromObject: Object.fromEntries(Object.entries(p).filter(([, v]) => v != null && v !== '')) as Record<string, string> });

/** Cliente del API REST (README §8). */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private get<T>(url: string, params = {}) {
    return firstValueFrom(this.http.get<T>(url, { params: parametros(params) }));
  }

  consultorio = () => this.get<InfoConsultorio>('/api/consultorio');
  especialidades = () => this.get<Especialidad[]>('/api/especialidades');
  medicos = (especialidad: string) => this.get<MedicoResumen[]>('/api/medicos', { especialidad });

  // Paciente
  disponibilidad = (medicoId: string, fecha?: string) => this.get<Disponibilidad>('/api/paciente/disponibilidad', { medicoId, fecha });
  reservar = (medicoId: string, fecha: string, horaInicio: string) =>
    firstValueFrom(this.http.post<Cita>('/api/citas', { medicoId, fecha, horaInicio }));
  misCitas = (pagina = 1) => this.get<{ proxima: Cita | null; historial: Cita[]; paginacion: Paginacion }>('/api/citas', { pagina });
  cita = (id: string) => this.get<{ cita: Cita; yapeNumero: string }>(`/api/citas/${id}`);
  pagar = (id: string, comprobante: File, nroOperacion: string) => {
    const form = new FormData();
    form.append('comprobante', comprobante);
    if (nroOperacion) form.append('nroOperacion', nroOperacion);
    return firstValueFrom(this.http.post<Cita>(`/api/citas/${id}/pago`, form));
  };
  perfil = () => this.get<Perfil>('/api/paciente/perfil');
  actualizarPerfil = (datos: Partial<Perfil>) => firstValueFrom(this.http.put<Perfil>('/api/paciente/perfil', datos));
  cambiarContrasena = (datos: { actual: string; nueva: string; confirmacion: string }) =>
    firstValueFrom(this.http.put<{ message: string }>('/api/paciente/contrasena', datos));

  // Médico
  agenda = (vista: string, fecha?: string, estado?: string | null) => this.get<Agenda>('/api/medico/agenda', { vista, fecha, estado });
  detalle = (id: string) => this.get<DetalleCita>(`/api/medico/citas/${id}`);
  accion = (id: string, accion: 'validar' | 'rechazar' | 'atendida' | 'no-asistio' | 'cancelar', observacion?: string) =>
    firstValueFrom(this.http.patch<Cita>(`/api/medico/citas/${id}/${accion}`, observacion ? { observacion } : {}));
  reporteCitas = (f: { desde: string; hasta: string; estado?: string | null; pagina?: number }) => this.get<ReporteCitas>('/api/medico/reportes/citas', f);
  reportePagos = (f: { desde: string; hasta: string; pagina?: number }) => this.get<ReportePagos>('/api/medico/reportes/pagos', f);

  /** Descarga un archivo protegido (PDF, Excel, constancia) con el token y lo abre o guarda. */
  async descargar(url: string, params: Record<string, string | null | undefined> = {}, abrir = false) {
    const res: HttpResponse<Blob> = await firstValueFrom(
      this.http.get(url, { params: parametros(params), responseType: 'blob', observe: 'response' }),
    );
    const nombre = /filename="?([^";]+)"?/.exec(res.headers.get('content-disposition') ?? '')?.[1] ?? 'archivo';
    const enlace = URL.createObjectURL(res.body!);
    if (abrir) window.open(enlace, '_blank', 'noopener');
    else {
      const a = Object.assign(document.createElement('a'), { href: enlace, download: nombre });
      a.click();
    }
    setTimeout(() => URL.revokeObjectURL(enlace), 60_000);
  }
}
