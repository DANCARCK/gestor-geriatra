import { Component, OnInit } from '@angular/core';
import { ToastrService } from 'ngx-toastr';
import { AuthService } from 'src/app/services/auth.service';
import { FacadeService } from 'src/app/services/facade.service';
import { GeriatraService } from 'src/app/services/geriatra.service';
import { Router } from '@angular/router';
import { Geriatra } from '../../interfaces/geriatra';
import { Login } from '../../interfaces/login';
import { HttpErrorResponse } from '@angular/common/http';
import { ErrorsService } from 'src/app/services/tools/errors.service';

declare var $:any;

@Component({
  selector: 'app-login-screen',
  templateUrl: './login-screen.component.html',
  styleUrls: ['./login-screen.component.css']
})
export class LoginScreenComponent implements OnInit{
  public email: string = "";
  public contrasena: string = "";
  public type: String = "password";
  public errors: any = {};
  public loading: boolean = false;

  constructor(
    private router: Router,
    private toast: ToastrService,
    private authService: AuthService,
    private facadeService: FacadeService,
    private geriatraService: GeriatraService,
    private errorService: ErrorsService
  ){}

  ngOnInit(): void {
  };

  // Funcion para iniciar la sesion con username y password
  public login() {
    if(this.email == '' || this.contrasena == ''){
      this.toast.error('Todos los campos son obligatorios', 'Error');
      return
    }

    this.errors = [];
    this.errors = this.facadeService.validarLogin(this.email, this.contrasena);
    if(!$.isEmptyObject(this.errors)){
      return false;
    }
    // Creamos el objeto
    const user: Login = {
      email: this.email,
      contrasena: this.contrasena
    }

    this.loading = true;
    this.geriatraService.login(user).subscribe({
      next: (token) => {
        this.authService.loginLS(token);
      },
      error: (e: HttpErrorResponse) => {
        this.errorService.msgError(e);
        this.loading = false;
      }
    });
    return
  }

  public showPassword(){
    if(this.type == "password"){
      //Muestra la contraseña
      $("#show-password").addClass("show-password");
      $("#show-password").attr("data-password", true);
      this.type = "text";
    }else if(this.type == "text"){
      //Oculta la contraseña
      $("#show-password").removeClass("show-password");
      $("#show-password").attr("data-password", false);
      this.type = "password";
    }
  }


}
