import { Injectable } from '@angular/core';
import { ErrorsService } from './tools/errors.service';
import { ValidatorService } from './tools/validator.service';

@Injectable({
  providedIn: 'root'
})
export class FacadeService {
  constructor(
    private errorService: ErrorsService,
    private validatorService: ValidatorService,
  ){ };

  public validarLogin(email: String, contrasena: String){
    var data = {
      "email": email,
      "contrasena": contrasena
    }
    let error: any = [];
    // Validaciones para el email or mail
    if(!this.validatorService.required(data["email"])){
      error["email"] = this.errorService.required;
    }else if(!this.validatorService.email(data["email"])){
      error["email"] = this.errorService.email;
    }else if(!this.validatorService.max(data["email"], 40)){
      error["email"] = this.errorService.max(100);
    }
    // Validaciones para el password
    if(!this.validatorService.required(data["contrasena"])){
      error["contrasena"] = this.errorService.required;
    }
    return error;
  }
}
