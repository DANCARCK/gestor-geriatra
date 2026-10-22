import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { CerosKatz } from 'src/app/interfaces/indice-katz/cerosKatz';
import { environment } from 'src/environments/environmets';

@Injectable({
  providedIn: 'root'
})
export class CerosKatzService {
  private myAppUrl: string;
  private myApiUrl: string;

  constructor(
    private http: HttpClient
  ) {
    this.myAppUrl = environment.endpoint;
    this.myApiUrl = 'api/cerosKATZ/';
  }

  public esquemaCerosKatz(){
    return {
      'posicion': '',
      'nota': '',
      'idTest': '',
    }
  }

  // Peticion http para optener todos los ceros de los test generados
  getListaCerosKatz():Observable<CerosKatz[]>{
    return this.http.get<CerosKatz[]>(`${this.myAppUrl}${this.myApiUrl}`)
  }

  // Peticion para obtener la lista de ceros por el id del test
  getCerosKatzByIdTest(idTest: number):Observable<any>{
    return this.http.get<any>(`${this.myAppUrl}${this.myApiUrl}${idTest}`)
  }

  // Peticion para insertar un registro a ceros Katz
  postCerosKatz(ceros: CerosKatz):Observable<any>{
    return this.http.post<any>(`${this.myAppUrl}${this.myApiUrl}`, ceros);
  }
}
