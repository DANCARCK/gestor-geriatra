import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export interface Paciente {
  folioPaciente: string;
  nombre: string;
  apellidos: string;
  fechaNacimiento: string;
  sexo: 'femenino' | 'masculino';
  edad: number;
}

export type DatosPacienteNuevo = Omit<Paciente, 'folioPaciente' | 'edad'>;

const URL_BASE = '/api/pacientes';

@Injectable({ providedIn: 'root' })
export class PacientesService {
  private readonly http = inject(HttpClient);

  listar(): Observable<Paciente[]> {
    return this.http.get<Paciente[]>(URL_BASE);
  }

  obtener(folioPaciente: string): Observable<Paciente> {
    return this.http.get<Paciente>(`${URL_BASE}/${encodeURIComponent(folioPaciente)}`);
  }

  crear(datos: DatosPacienteNuevo): Observable<Paciente> {
    return this.http.post<Paciente>(URL_BASE, datos);
  }
}
