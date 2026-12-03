import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

export interface SolicitudRegistro {
  email: string;
  contrasena: string;
  cedulaProfesional: string;
  nombre: string;
  apellidos: string;
  fechaNacimiento: string;
  sexo: 'femenino' | 'masculino';
}

@Injectable({ providedIn: 'root' })
export class RegistroService {
  private readonly http = inject(HttpClient);

  solicitar(datos: SolicitudRegistro): Observable<void> {
    return this.http.post<void>('/api/cuentas/solicitudes', datos).pipe(map(() => undefined));
  }
}
