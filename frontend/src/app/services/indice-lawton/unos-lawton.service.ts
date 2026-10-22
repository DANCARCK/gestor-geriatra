import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { UnosLawton } from 'src/app/interfaces/indice-lawton/unosLawton';
import { environment } from 'src/environments/environmets';

@Injectable({
  providedIn: 'root'
})
export class UnosLawtonService {
  private myAppUrl: string;
  private myApiUrl: string;

  constructor(
    private http: HttpClient
  ) {
    this.myAppUrl = environment.endpoint;
    this.myApiUrl = 'api/unosLawton/';
  }

  public esquemaUnosLawton(){
    return {
      'posicion': '',
      'nota': '',
      'idTest': '',
    }
  }


  // Peticion http para optener todos los unos de los test generados
  getListaUnosLawton():Observable<UnosLawton[]>{
    return this.http.get<UnosLawton[]>(`${this.myAppUrl}${this.myApiUrl}`)
  }

  // Peticion para obtener la lista de ceros por el id del test
  getUnosLawtonByIdTest(idTest: number):Observable<any>{
    return this.http.get<any>(`${this.myAppUrl}${this.myApiUrl}${idTest}`)
  }

  // Peticion para insertar un registro a ceros Lawton
  postUnosLawton(unos: UnosLawton):Observable<any>{
    return this.http.post<any>(`${this.myAppUrl}${this.myApiUrl}`, unos);
  }
}
