import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export type TipoTest = 'katz' | 'lawton' | 'sppb' | 'minicog' | 'mmse';
export type VistaTest = 'formulario' | 'historial';

@Injectable({ providedIn: 'root' })
export class TestsService {
  private readonly http = inject(HttpClient);

  abrir(tipoTest: TipoTest, folioPaciente: string, vista: VistaTest = 'formulario'): Observable<{ url: string }> {
    return this.http.post<{ url: string }>('/api/tests/acceso', { tipoTest, folioPaciente, vista });
  }
}
