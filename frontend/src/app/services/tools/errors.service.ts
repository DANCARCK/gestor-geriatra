import { Injectable } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { ToastrService } from 'ngx-toastr';

@Injectable({
  providedIn: 'root'
})
export class ErrorsService {
  public generic: string;
  public required: string;
  public numeric: string;
  public betweenDate: string;
  public email: string;
  public words: string;

  constructor(
    private toast: ToastrService
  ) {
    this.generic = 'Favor de verificar el tipo de dato introducido no es válido';
    this.required = 'Campo requerido';
    this.numeric = 'Solo se aceptan valores numéricos';
    this.betweenDate = 'Fecha no es válida';
    this.email = 'Favor de introducir un correo con el formato correcto';
    this.words = 'Los valores numericos no son aceptados'
  }

  between(min: any, max: any) {
    return 'El valor introducido debe de ser entre ' + min + ' y ' + max;
  }

  max(size: any) {
    return 'Se excedió la longitud del campo aceptada: ' + size;
  }

  min(size: any) {
    return 'El campo no cumple la longitud aceptada: ' + size;
  }

  msgError(e: HttpErrorResponse){
    if(e.error.msg) {
      this.toast.error(e.error.msg, 'Error');
    }else{
      this.toast.error('Upps ocurrio un error, comuniquese con el administrador', 'Error');
    }
  }
}
