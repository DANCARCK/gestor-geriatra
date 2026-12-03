import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

export type EstadoSolicitud = 'pendiente' | 'aprobada' | 'rechazada';

export interface Solicitud {
  folioGeriatra: string;
  email: string;
  nombre: string;
  apellidos: string;
  cedulaProfesional: string;
  estado: EstadoSolicitud;
  fechaSolicitud: string;
  fechaRevision: string | null;
  motivoRechazo: string;
}

const URL_BASE = '/api/administracion/solicitudes';

@Injectable({ providedIn: 'root' })
export class SolicitudesService {
  private readonly http = inject(HttpClient);

  listar(estado: EstadoSolicitud): Observable<Solicitud[]> {
    return this.http.get<Solicitud[]>(URL_BASE, { params: { estado } });
  }

  aprobar(folioGeriatra: string): Observable<void> {
    return this.http.post(`${URL_BASE}/${encodeURIComponent(folioGeriatra)}/aprobar`, {}).pipe(map(() => undefined));
  }

  rechazar(folioGeriatra: string, motivo: string): Observable<void> {
    return this.http.post(`${URL_BASE}/${encodeURIComponent(folioGeriatra)}/rechazar`, { motivo }).pipe(map(() => undefined));
  }
}
