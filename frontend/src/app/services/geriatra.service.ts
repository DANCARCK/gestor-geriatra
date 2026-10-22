import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { ValidatorService } from './tools/validator.service';
import { ErrorsService } from './tools/errors.service';
import { environment } from 'src/environments/environmets';
import { Observable } from 'rxjs';
import { Geriatra } from '../interfaces/geriatra';
import { Login } from '../interfaces/login';

@Injectable({
  providedIn: 'root'
})
export class GeriatraService {
  private myAppUrl: string;
  private myApiUrl: string;

  constructor(
    private http: HttpClient,
    private validatorService: ValidatorService,
    private errorService: ErrorsService,
  ){
      this.myAppUrl = environment.endpoint;
      this.myApiUrl = 'api/geriatras/';
  }


  public esquemaGeriatra(){
    return{
      'cedula': '',
      'email': '',
      'contrasena': '',
      'nombre': '',
      'apellidos': '',
      'fechaNacimiento': '',
      'edad': '',
      'sexo': '',
    }
  }

  public validarGeriatra(data: any, editar: boolean){
    let error: any = [];

    if(!this.validatorService.required(data["cedula"])){
      error["cedula"] = this.errorService.required;
    }else if(!this.validatorService.min(data["cedula"], 7)){
      error["cedula"] = this.errorService.min(17);
      alert("La longitud de caracteres de la cedula es menor, deben ser 8");
    }else if(!this.validatorService.max(data["cedula"], 9)){
      error["cedula"] = this.errorService.max(19);
      alert("La longitud de caracteres de la cedula es mayor, deben ser 8");
    }

    if(!this.validatorService.required(data["email"])){
      error["email"] = this.errorService.required;
    }else if(!this.validatorService.max(data["email"], 40)){
      error["email"] = this.errorService.max(40);
    }else if (!this.validatorService.email(data['email'])) {
      error['email'] = this.errorService.email;
    }

    if(!this.validatorService.required(data["contrasena"])){
      error["contrasena"] = this.errorService.required;
    }

    if(!this.validatorService.required(data["nombre"])){
      error["nombre"] = this.errorService.required;
    }

    if(!this.validatorService.required(data["apellidos"])){
      error["apellidos"] = this.errorService.required;
    }

    if(!this.validatorService.required(data["fechaNacimiento"])){
      error["fechaNacimiento"] = this.errorService.required;
    }

    if(!this.validatorService.required(data["sexo"])){
      error["sexo"] = this.errorService.required;
    }

    return error;
  }

  public login(user: Login): Observable<string>{
    return this.http.post<string>(`${this.myAppUrl}${this.myApiUrl}login`, user);
  }

  public postGeriatra(geriatra: Geriatra): Observable<any>{
    return this.http.post<any>(`${this.myAppUrl}${this.myApiUrl}`, geriatra);
  }

  public getGeriatras(): Observable<Geriatra[]>{
      return this.http.get<Geriatra[]>(`${this.myAppUrl}${this.myApiUrl}`)
  }

  public getGeriatraById(idGeriatra: number): Observable<any>{
    return this.http.get<any>(`${this.myAppUrl}${this.myApiUrl}${idGeriatra}`);
  }




}
