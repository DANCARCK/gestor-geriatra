import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environmets';

export type TipoTest = 'katz' | 'lawton' | 'sppb' | 'minicog';

@Injectable({
  providedIn: 'root'
})
export class TestsAccesoService {
  private myAppUrl: string;
  private myApiUrl: string;

  constructor(
    private http: HttpClient
  ){
    this.myAppUrl = environment.endpoint;
    this.myApiUrl = 'api/tests/acceso';
  }

  // Pide al backend la URL del shell de tests (con el codigo de acceso) para un paciente
  getUrlAcceso(tipoTest: TipoTest, folioPaciente: string): Observable<{ url: string }>{
    return this.http.post<{ url: string }>(`${this.myAppUrl}${this.myApiUrl}`, { tipoTest, folioPaciente });
  }
}
