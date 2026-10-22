import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { TestLawton } from 'src/app/interfaces/indice-lawton/testLawton';
import { environment } from 'src/environments/environmets';

@Injectable({
  providedIn: 'root'
})
export class TestLawtonService {
  private myAppUrl: string;
  private myApiUrl: string;

  constructor(
    private http: HttpClient
  ) {
    this.myAppUrl = environment.endpoint;
    this.myApiUrl = 'api/testLawton/';
  }

  public esquemaTestLawton(){
    return {
      'idPaciente': '',
      'resultado': '',
      'fechaCreacion': ''
    }
  }

  // Peticion http para optener todos los testLawton generados
  getListaTestLawton():Observable<TestLawton[]>{
    return this.http.get<TestLawton[]>(`${this.myAppUrl}${this.myApiUrl}`)
  }

  // Peticion para obtener la lista de test por el id del paciente
  getTestLawtonByIdPaciente(idPaciente: string):Observable<any>{
    return this.http.get<any>(`${this.myAppUrl}${this.myApiUrl}${idPaciente}`)
  }

  validarTestLawtonByIdPaciente(idPaciente: string):Observable<any>{
    return this.http.get<any>(`${this.myAppUrl}${this.myApiUrl}validar/${idPaciente}`)
  }

  // Peticion para insertar un test Lawton
  postTestLawton(test: TestLawton):Observable<any>{
    return this.http.post<any>(`${this.myAppUrl}${this.myApiUrl}`,test);
  }

}
