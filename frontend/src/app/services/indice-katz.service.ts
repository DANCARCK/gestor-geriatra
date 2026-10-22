import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environmets';
import { IndiceKatz } from '../interfaces/indiceKatz';

@Injectable({
  providedIn: 'root'
})
export class IndiceKatzService {
  private myAppUrl: string;
  private myApiUrl: string;

  constructor(
    private http: HttpClient
  ) {
    this.myAppUrl = environment.endpoint;
    this.myApiUrl = 'api/indiceKATZ/';
  }

  public esquemaIndiceKATZ(){
    return{
      'idPaciente':'',
      'resBano':'true',
      'motivoBano':'',
      'resVestido':'true',
      'motivoVestido':'',
      'resSanitario':'true',
      'motivoSanitario':'',
      'resTransferencias':'true',
      'motivoTransferencias':'',
      'resContinencia':'true',
      'motivoContinencia':'',
      'resAlimentacion':'true',
      'motivoAlimentacion':'',
      'resultado':'',
      'calificacion':'',
    }
  }


  // Peticion para obtener todos los indices katz de todos los pacientes
  getListIndicesKatz(): Observable<IndiceKatz[]>{
    return this.http.get<IndiceKatz[]>(`${this.myAppUrl}${this.myApiUrl}`)
  }

  // Peticion para obtener los indices katz de un paciente por medio de su ID
  getIndiceKatzPaciente(idPaciente: number): Observable<any>{
    return this.http.get<any>(`${this.myAppUrl}${this.myApiUrl}${idPaciente}`);
  }

  // Paticion para registrar un indice Katz
  postIndiceKatzPaciente(idPaciente: number, paciente: IndiceKatz): Observable<any>{
    return this.http.post<any>(`${this.myAppUrl}${this.myApiUrl}${idPaciente}`, paciente);
  }



}
