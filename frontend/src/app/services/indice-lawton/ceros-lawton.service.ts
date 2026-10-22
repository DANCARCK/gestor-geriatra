import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { CerosLawton } from 'src/app/interfaces/indice-lawton/cerosLawton';
import { environment } from 'src/environments/environmets';

@Injectable({
  providedIn: 'root'
})
export class CerosLawtonService {
  private myAppUrl: string;
  private myApiUrl: string;

  constructor(
    private http: HttpClient
  ) {
    this.myAppUrl = environment.endpoint;
    this.myApiUrl = 'api/cerosLawton/';
  }

  public esquemaCerosLawton(){
    return {
      'posicion': '',
      'nota': '',
      'idTest': '',
    }
  }

  // Peticion http para optener todos los ceros de los test generados
  getListaCerosLawton():Observable<CerosLawton[]>{
    return this.http.get<CerosLawton[]>(`${this.myAppUrl}${this.myApiUrl}`)
  }

  // Peticion para obtener la lista de ceros por el id del test
  getCerosLawtonByIdTest(idTest: number):Observable<any>{
    return this.http.get<any>(`${this.myAppUrl}${this.myApiUrl}${idTest}`)
  }

  // Peticion para insertar un registro a ceros Lawton
  postCerosLawton(ceros: CerosLawton):Observable<any>{
    return this.http.post<any>(`${this.myAppUrl}${this.myApiUrl}`, ceros);
  }
}
