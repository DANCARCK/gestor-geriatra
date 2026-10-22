import { Component, OnInit } from '@angular/core';
import { Location } from '@angular/common'
import { ActivatedRoute, Router } from '@angular/router';
import { GeriatraService } from 'src/app/services/geriatra.service';
import { ToastrService } from 'ngx-toastr';
import { HttpErrorResponse } from '@angular/common/http';
import { ErrorsService } from 'src/app/services/tools/errors.service';
declare var $:any;

@Component({
  selector: 'app-registro-geriatra',
  templateUrl: './registro-geriatra.component.html',
  styleUrls: ['./registro-geriatra.component.css']
})
export class RegistroGeriatraComponent implements OnInit{
  public hide_1: boolean = false;
  public hide_2: boolean = false;
  public type: String = "password";
  public type2: String = "password";
  public confirmPassword: string = '';

  public errors: any = {};
  public editar: boolean = false;
  public loading: boolean = false;

  public idGeriatra: Number = 0;
  public geriatra:any = {};


  public opciones:any[]= [
    {value: '1', viewValue: 'Femenino'},
    {value: '2', viewValue: 'Masculino'},
  ]

  constructor(
    private location : Location,
    private router: Router,
    private toast: ToastrService,
    public activatedRoute: ActivatedRoute,
    public geriatraService: GeriatraService,
    private errorService: ErrorsService
  ){}

  ngOnInit(): void {
    if(this.activatedRoute.snapshot.params['idGeriatra'] != undefined){
      this.editar = true;
      //Asignamos a nuestra variable global el valor del ID que viene por la URL
      this.idGeriatra = this.activatedRoute.snapshot.params['idGeriatra'];
    }else{
      this.geriatra = this.geriatraService.esquemaGeriatra();
    }
  }

  public regresar(){
    this.location.back();
  }

  public registrar(){
    this.errors = [];
    this.errors = this.geriatraService.validarGeriatra(this.geriatra, this.editar)
    if(!$.isEmptyObject(this.errors)){
      return false;
    }
    // Validar que las contraseñas coincidan
    if(this.geriatra.contrasena != this.confirmPassword){
      this.toast.error('Las contraseñas deben coincidir', 'Error');
      return
    }
    // Calcular la edad
    this.loading = true;
    this.calcularEdad();
    this.geriatraService.postGeriatra(this.geriatra).subscribe({
      next: (v) => {
        this.loading = false;
        this.toast.success(`¡El geriatra ${this.geriatra.nombre} ha sido creado con exito` , 'Geriatra Registrado');
        this.router.navigate(['/login']);
      },
      error: (e: HttpErrorResponse) => {
        this.loading = false;
        this.errorService.msgError(e);
      }
    });
    return
  }

  public changeFecha(event :any){
    this.geriatra.fechaNacimiento = event.value.toISOString().split("T")[0];
  }

  calcularEdad() {
    if (this.geriatra.fechaNacimiento) {
      const myDate = new Date(this.geriatra.fechaNacimiento);
      const hoy = new Date();
      let edad = hoy.getFullYear() - myDate.getFullYear();
      const mes = hoy.getMonth() - myDate.getMonth();
      if (mes < 0 || (mes === 0 && hoy.getDate() < myDate.getDate())) {
        edad--;
      }
      this.geriatra.edad = String(edad)
    }
  }

  changeSelect(event:any){
    this.geriatra.sexo = event.value;
  }

  showPassword()
  {
    if(this.type == 'password'){
      this.type = 'text';
      this.hide_1 = true;
    }
    else{
      this.type = 'password';
      this.hide_1 = false;
    }
  }

  showPwdConfirmar()
  {
    if(this.type2 == 'password'){
      this.type2 = 'text';
      this.hide_2 = true;
    }
    else{
      this.type2 = 'password';
      this.hide_2 = false;
    }
  }



}
