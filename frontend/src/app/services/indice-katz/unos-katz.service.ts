import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { UnosKatz } from 'src/app/interfaces/indice-katz/unosKatz';
import { environment } from 'src/environments/environmets';

@Injectable({
  providedIn: 'root'
})
export class UnosKatzService {
  private myAppUrl: string;
  private myApiUrl: string;

  constructor(
    private http: HttpClient
  ) {
    this.myAppUrl = environment.endpoint;
    this.myApiUrl = 'api/unosKATZ/';
  }

  public esquemaUnosKatz(){
    return {
      'posicion': '',
      'nota': '',
      'idTest': '',
    }
  }


  // Peticion http para optener todos los unos de los test generados
  getListaUnosKatz():Observable<UnosKatz[]>{
    return this.http.get<UnosKatz[]>(`${this.myAppUrl}${this.myApiUrl}`)
  }

  // Peticion para obtener la lista de ceros por el id del test
  getUnosKatzByIdTest(idTest: number):Observable<any>{
    return this.http.get<any>(`${this.myAppUrl}${this.myApiUrl}${idTest}`)
  }

  // Peticion para insertar un registro a ceros Katz
  postUnosKatz(unos: UnosKatz):Observable<any>{
    return this.http.post<any>(`${this.myAppUrl}${this.myApiUrl}`, unos);
  }
}
