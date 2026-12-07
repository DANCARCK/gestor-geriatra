import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

/** Identificador que define el gateway (p. ej. `katz`, `diaz-veiga`); el gestor no lleva la lista escrita. */
export type TipoTest = string;
export type VistaTest = 'formulario' | 'historial';
export type EstadoTest = 'con_registros' | 'sin_registros' | 'no_disponible';

export interface CatalogoTest {
  tipoTest: TipoTest;
  nombre: string;
  disponible: boolean;
}

export interface Catalogo {
  total: number;
  disponibles: number;
  tests: CatalogoTest[];
}

/** Último registro del paciente en un test; los campos de resultado varían un poco de un test a otro. */
export interface UltimoResultado {
  idTest: number;
  fechaCreacion: string;
  resultado?: number | null;
  calificacion?: string | null;
  interpretacion?: string | null;
}

export interface ResumenTest {
  tipoTest: TipoTest;
  nombre: string;
  estado: EstadoTest;
  tieneRegistros: boolean | null;
  ultimo: UltimoResultado | null;
  error: { code: string; message: string } | null;
}

export interface ResumenPaciente {
  idPaciente: string;
  idGeriatra: string;
  tests: ResumenTest[];
}

@Injectable({ providedIn: 'root' })
export class TestsService {
  private readonly http = inject(HttpClient);

  abrir(tipoTest: TipoTest, folioPaciente: string, vista: VistaTest = 'formulario'): Observable<{ url: string }> {
    return this.http.post<{ url: string }>('/api/tests/acceso', { tipoTest, folioPaciente, vista });
  }

  catalogo(): Observable<Catalogo> {
    return this.http.get<Catalogo>('/api/tests/catalogo');
  }

  /** Por test: si el paciente tiene registros y el último. Sin `tests`, todos los habilitados. */
  resumen(folioPaciente: string, tests?: readonly TipoTest[]): Observable<ResumenPaciente> {
    const params = tests && tests.length > 0 ? new HttpParams().set('tests', tests.join(',')) : undefined;
    return this.http.get<ResumenPaciente>(`/api/tests/resumen/${encodeURIComponent(folioPaciente)}`, { params });
  }
}
