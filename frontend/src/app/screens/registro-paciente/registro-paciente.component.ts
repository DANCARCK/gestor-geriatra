import { Component, OnInit } from '@angular/core';
import { Location } from '@angular/common'
import { ActivatedRoute, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { PacienteService } from 'src/app/services/paciente.service';
import { ErrorsService } from 'src/app/services/tools/errors.service';
import { HttpErrorResponse } from '@angular/common/http';

declare var $:any;


@Component({
  selector: 'app-registro-paciente',
  templateUrl: './registro-paciente.component.html',
  styleUrls: ['./registro-paciente.component.css']
})
export class RegistroPacienteComponent implements OnInit{
  public errors: any = {};
  public editar: boolean = false;
  public loading: boolean = false;

  public idPaciente: string = '';
  public idGeriatra: string = '1';
  public folioPaciente: string = '';
  public paciente:any = {};


  public opciones:any[]= [
    {value: '1', viewValue: 'Femenino'},
    {value: '2', viewValue: 'Masculino'},
  ]
  constructor(
    private location : Location,
    private router: Router,
    private toast: ToastrService,
    public activatedRoute: ActivatedRoute,
    public pacienteService: PacienteService,
    private errorService: ErrorsService
  ){}

  ngOnInit(): void {
    if(this.activatedRoute.snapshot.params['idPaciente'] != undefined){
      this.editar = true;
      //Asignamos a nuestra variable global el valor del ID que viene por la URL
      this.idPaciente = this.activatedRoute.snapshot.params['idPaciente'];
    }else{
      this.paciente = this.pacienteService.esquemaPaciente();
    }
  }

  generarFolioAleatorio(): Promise<void> {
    return new Promise((resolve, reject) => {
      const folioAleatorio = Math.floor(Math.random() * 90000000) + 10000000;
      this.folioPaciente = folioAleatorio.toString();

      this.pacienteService.validar(this.folioPaciente).subscribe({
        next: (response: { exists: boolean }) => {
          if (response.exists) {
            this.generarFolioAleatorio().then(resolve).catch(reject);
          } else {
            this.paciente.folioPaciente = this.folioPaciente;
            resolve();
          }
        },
        error: (error) => {
          console.error('Error al validar el folio:', error);
          reject(error);
        }
      });
    });
  }

  public registrar(){
    this.errors = [];
    this.errors = this.pacienteService.validarPaciente(this.paciente, this.editar)
    if(!$.isEmptyObject(this.errors)){
      return false;
    }
    this.loading = true;
    this.calcularEdad();
    this.paciente.idGeriatra = '1';
    this.generarFolioAleatorio()
    .then(() => {
      this.pacienteService.postPaciente(this.paciente).subscribe({
        next: (v) => {
          this.loading = false;
          this.toast.success(`¡El paciente ${this.paciente.nombre} ha sido creado con éxito`, 'Paciente Registrado');
          this.location.back();
        },
        error: (e: HttpErrorResponse) => {
          this.loading = false;
          this.errorService.msgError(e);
        }
      });
    })
    .catch((error) => {
      this.loading = false;
      console.error('Error generando el folio:', error);
    });
    return
  }

  public changeFecha(event :any){
    this.paciente.fechaNacimiento = event.value.toISOString().split("T")[0];
  }

  calcularEdad() {
    if (this.paciente.fechaNacimiento) {
      const myDate = new Date(this.paciente.fechaNacimiento);
      const hoy = new Date();
      let edad = hoy.getFullYear() - myDate.getFullYear();
      const mes = hoy.getMonth() - myDate.getMonth();
      if (mes < 0 || (mes === 0 && hoy.getDate() < myDate.getDate())) {
        edad--;
      }
      this.paciente.edad = String(edad)
    }
  }

  changeSelect(event:any){
    this.paciente.sexo = event.value;
  }

  public regresar(){
    this.location.back();
  }

}
