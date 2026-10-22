import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from 'src/environments/environmets';
import { ErrorsService } from './tools/errors.service';
import { ValidatorService } from './tools/validator.service';
import { Observable } from 'rxjs';
import { Paciente } from '../interfaces/paciente';

@Injectable({
  providedIn: 'root'
})
export class PacienteService {
  private myAppUrl: string;
  private myApiUrl: string;

  constructor(
    private http: HttpClient,
    private validatorService: ValidatorService,
    private errorService: ErrorsService,
  ){
      this.myAppUrl = environment.endpoint;
      this.myApiUrl = 'api/pacientes/';
  }

  public esquemaPaciente(){
    return{
      'idGeriatra': '',
      'folioPaciente': '',
      'nombre': '',
      'apellidos': '',
      'fechaNacimiento': '',
      'edad': '',
      'sexo': '',
    }
  }

  public validarPaciente(data: any, editar: boolean){
    let error: any = [];
    if(!this.validatorService.required(data["nombre"])){
      error["nombre"] = this.errorService.required;
    }if(!this.validatorService.words(data["nombre"])){
      error["nombre"] = this.errorService.words;
    }

    if(!this.validatorService.required(data["apellidos"])){
      error["apellidos"] = this.errorService.required;
    }if(!this.validatorService.words(data["apellidos"])){
      error["apellidos"] = this.errorService.words;
    }

    if(!this.validatorService.required(data["fechaNacimiento"])){
      error["fechaNacimiento"] = this.errorService.required;
    }

    if(!this.validatorService.required(data["sexo"])){
      error["sexo"] = this.errorService.required;
    }

    return error;
  }

  getPacientes(): Observable<Paciente[]> {
    return this.http.get<Paciente[]>(`${this.myAppUrl}${this.myApiUrl}`)
  }

  validar(folioPaciente: string):Observable<any>{
    return this.http.get<any>(`${this.myAppUrl}${this.myApiUrl}validar/${folioPaciente}`)
  }

  postPaciente(paciente: Paciente): Observable<any>{
    return this.http.post<any>(`${this.myAppUrl}${this.myApiUrl}`, paciente)
  }

  getPacienteByFolio(folio: string): Observable<any>{
    return this.http.get<any>(`${this.myAppUrl}${this.myApiUrl}${folio}`);
  }
}
