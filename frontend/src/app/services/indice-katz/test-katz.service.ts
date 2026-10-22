import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { TestKatz } from 'src/app/interfaces/indice-katz/testKatz';
import { environment } from 'src/environments/environmets';

@Injectable({
  providedIn: 'root'
})
export class TestKatzService {
  private myAppUrl: string;
  private myApiUrl: string;

  constructor(
    private http: HttpClient
  ) {
    this.myAppUrl = environment.endpoint;
    this.myApiUrl = 'api/testKATZ/';
  }

  public esquemaTestKatz(){
    return {
      'idPaciente': '',
      'resultado': '',
      'calificacion': '',
      'fechaCreacion': ''
    }
  }

  // Peticion http para optener todos los testKatz generados
  getListaTestKatz():Observable<TestKatz[]>{
    return this.http.get<TestKatz[]>(`${this.myAppUrl}${this.myApiUrl}`)
  }

  // Peticion para obtener la lista de test por el id del paciente
  getTestKatzByIdPaciente(idPaciente: string):Observable<any>{
    return this.http.get<any>(`${this.myAppUrl}${this.myApiUrl}${idPaciente}`)
  }

  validarTestKatzByIdPaciente(idPaciente: string):Observable<any>{
    return this.http.get<any>(`${this.myAppUrl}${this.myApiUrl}validar/${idPaciente}`)
  }

  // Peticion para insertar un test Katz
  postTestKatz(test: TestKatz):Observable<any>{
    return this.http.post<any>(`${this.myAppUrl}${this.myApiUrl}`,test);
  }


}
