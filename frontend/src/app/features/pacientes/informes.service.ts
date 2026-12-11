import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Paciente } from './pacientes.service';
import { EstadoTest, TipoTest } from './tests.service';

export interface FilaHistorial {
  idTest: number;
  fechaCreacion: string;
  resultado?: number | null;
  puntuacionMax?: number | null;
  calificacion?: string | null;
  categoria?: string | null;
  interpretacion?: string | null;
}

export interface TestInforme {
  tipoTest: TipoTest;
  nombre: string;
  estado: EstadoTest;
  tieneRegistros: boolean | null;
  error: { code: string; message: string } | null;
  historial: FilaHistorial[];
}

export interface GeriatraInforme {
  folioGeriatra: string;
  nombre: string;
  apellidos: string;
  cedulaProfesional: string;
}

export interface Informe {
  generadoEn: string;
  paciente: Paciente;
  geriatra: GeriatraInforme;
  tests: TestInforme[];
}

@Injectable({ providedIn: 'root' })
export class InformesService {
  private readonly http = inject(HttpClient);

  obtener(folioPaciente: string): Observable<Informe> {
    return this.http.get<Informe>(`/api/informes/${encodeURIComponent(folioPaciente)}`);
  }
}
