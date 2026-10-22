import { Location } from '@angular/common';
import { IndiceKatz } from './../../interfaces/indiceKatz';
import { Component, OnInit } from '@angular/core';
import { ToastrService } from 'ngx-toastr';
import { IndiceKatzService } from 'src/app/services/indice-katz.service';
import { MatDialog } from '@angular/material/dialog';
import { ResultadoIndiceComponent } from 'src/app/modals/indice-katz/resultado-indice/resultado-indice.component';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from 'src/app/services/auth.service';
import { TestKatzService } from 'src/app/services/indice-katz/test-katz.service';
import { UnosKatzService } from 'src/app/services/indice-katz/unos-katz.service';
import { CerosKatzService } from 'src/app/services/indice-katz/ceros-katz.service';

@Component({
  selector: 'app-indice-katz',
  templateUrl: './indice-katz.component.html',
  styleUrls: ['./indice-katz.component.css']
})
export class IndiceKATZComponent implements OnInit {
  testKatz: any = {};
  cerosKatz: any = {};
  unosKatz: any = {};
  idTest: number = 0;
  descripcionCalif: string = '';

  incisos = [
    {
      titulo: '1) Baño (Esponja, Regadera o Tina)',
      descripcion: 'No recibe asistencia (puede entrar y salir de la tina u otra forma de baño).',
      descripcion1: 'Que reciba sistencia durante el baño en una sola parte del cuerpo. (ej. espalda o pierna).',
      descripcion2: 'Que reciba asistencia durante el baño en más de una parte.',
      respuesta: true,
      nota: '',
      mostrarNota: false
    },
    {
      titulo: '2) Vestido ',
      descripcion: 'Que pueda tomar las prendas y vestirse completamente, sin asistencia. ',
      descripcion1: 'Que pueda tomar las prendas y vestirse sin asistencia excepto en abrocharse los zapatos.',
      descripcion2: 'Que reciba asistencia para tomar las prendas y vestirse.',
      respuesta: true,
      nota: '',
      mostrarNota: false
    },
    {
      titulo: '3) Uso del sanitario ',
      descripcion: 'Sin ninguna asistencia (puede utilizar algún objeto de soporte como bastón o silla de reudas y/o que pueda arreglar su ropa o el uso de pañal o cómodo).',
      descripcion1: 'Que reciba asistencia al ir al baño, en limpiarse y que pueda manerjar por si a el pañal o cómodo vaciándolo.',
      descripcion2: 'Que no vaya al baño por si mismo/a',
      respuesta: true,
      nota: '',
      mostrarNota: false
    },
    {
      titulo: '4) Transferencias',
      descripcion: 'Si se mueve dentro y fuera de la cama y silla sin ninguna asistencia (puede estar utilizando un auxiliar de la marcha u objeto de soporte).',
      descripcion1: 'Que pueda moverse dentro y fuera de la cama y silla con asistencia.',
      descripcion2: 'Que no pueda salir de la cama.',
      respuesta: true,
      nota: '',
      mostrarNota: false
    },
    {
      titulo: '5) Continencia',
      descripcion: 'Control total de esfinteres.',
      descripcion1: 'Que tenga accidentes ocasionales que no afectan su vida social.',
      descripcion2: 'Necesita ayuda para supervición del control de esfinteres, utiliza sonda o es incontinente.',
      respuesta: true,
      nota: '',
      mostrarNota: false
    },
    {
      titulo: '6) Alimentación',
      descripcion: ' Que se alimente por si solo sin asistencia alguna.',
      descripcion1: 'Que se alimente solo y que tenga asistencia sólo para cortar la carne o untar mantequilla.',
      descripcion2: 'Que reciba asistencia en la alimentación o que se aliente parcial o totalmente por via enteral o parental',
      respuesta: true,
      nota: '',
      mostrarNota: false
    },
  ];

  calificaciones = [
    { calif: 'A', desc: 'Independencia en todas las actividades básicas de la vida diaria.' },
    { calif: 'B', desc: 'Independencia en todas las actividades menos en una.' },
    { calif: 'C', desc: 'Independencia en todo menos en bañarse y otra actividad adicional.' },
    { calif: 'D', desc: 'Independencia en todo menos bañarse, vestirse y otra actividad adicional.' },
    { calif: 'E', desc: 'Dependencia en el baño, vestido, uso del sanitario y otra actividad.' },
    { calif: 'F', desc: 'Dependencia en el baño, vestido, uso del sanitario, transferencias y otra actividad.' },
    { calif: 'G', desc: 'Dependencia en las seis actividades básicas de la vida diaria.' },
    { calif: 'H', desc: 'Dependencia en dos actividades pero que no clasifican en C, D, E y F.' }
  ];

  constructor(
    private router: Router,
    private dialog: MatDialog,
    private location: Location,
    private toast: ToastrService,
    private authService: AuthService,
    public activatedRoute: ActivatedRoute,
    private testKatzService: TestKatzService,
    private unosKatzService: UnosKatzService,
    private cerosKatzService: CerosKatzService,
    private indiceKatzService: IndiceKatzService
  ) {}

  ngOnInit(): void {
    if (!this.authService.isAuthenticated()) {
      console.log("Usuario NO Autenticado")
      this.router.navigate(["login"])
    }
    if(this.activatedRoute.snapshot.params['idPaciente'] != undefined){
      this.testKatz = this.testKatzService.esquemaTestKatz();
      this.unosKatz = this.unosKatzService.esquemaUnosKatz();
      this.cerosKatz = this.cerosKatzService.esquemaCerosKatz();
      this.testKatz.idPaciente = this.activatedRoute.snapshot.params['idPaciente'];
    }
  }

  calcularResultado() {
    const suma = this.incisos.reduce((acc, inciso) => acc + (inciso.respuesta ? 1 : 0), 0);
    this.testKatz.resultado = suma;

    // Evaluación de respuestas si las respuesta son negativas
    const dependientes = this.incisos.filter(p => !p.respuesta).length;

    // Evalucacion de la calificacion
    if (dependientes === 0) this.asignarCalificacion(0);
    else if (dependientes === 1) this.asignarCalificacion(1);
    else if (!this.incisos[0].respuesta && dependientes === 2) this.asignarCalificacion(2);
    else if (!this.incisos[0].respuesta && !this.incisos[1].respuesta && dependientes === 3) this.asignarCalificacion(3);
    else if (!this.incisos[0].respuesta && !this.incisos[1].respuesta && !this.incisos[2].respuesta && dependientes === 4) this.asignarCalificacion(4);
    else if (!this.incisos[0].respuesta && !this.incisos[1].respuesta && !this.incisos[2].respuesta && !this.incisos[3].respuesta && dependientes === 5) this.asignarCalificacion(5);
    else if (dependientes === 6) this.asignarCalificacion(6);
    else if (dependientes === 2) this.asignarCalificacion(7);
    else this.asignarCalificacion(7);
  }

  asignarCalificacion(index: number) {
    this.testKatz.calificacion = this.calificaciones[index].calif;
    this.descripcionCalif = this.calificaciones[index].desc;
  }

  obtenerFecha(): void {
    const ahora = new Date();
    const anio = ahora.getFullYear();
    const mes = String(ahora.getMonth() + 1).padStart(2, '0');
    const dia = String(ahora.getDate()).padStart(2, '0');
    this.testKatz.fechaCreacion = `${anio}-${mes}-${dia}`;
  }

  registrarTestKatz(){
    this.testKatzService.postTestKatz(this.testKatz).subscribe(
      (response) => {
        this.idTest = response.idTest;
        this.validarNota(this.idTest);
        this.toast.success("¡Registro exitoso!", "Indice KATZ registrado con exito");
      }, (error) => {
        this.toast.error("¡Hubo un problema!", "Falla al registrar el indice KATZ");
      }
     )
  }

  validarNota(idTest: number){
    this.incisos.forEach((inciso, index) => {
      if (inciso.nota !== "") {
        if (inciso.respuesta) {
          this.unosKatz.posicion = index + 1;
          this.unosKatz.nota = inciso.nota;
          this.unosKatz.idTest = idTest;
          this.unosKatzService.postUnosKatz(this.unosKatz).subscribe(
            (response) => {
              console.log("Nota agregada correctamente");
            },(error) => {
              console.log("Ocurrio un error al agregar la nota");
            }
          )
        } else {
          this.cerosKatz.posicion = index + 1;
          this.cerosKatz.nota = inciso.nota;
          this.cerosKatz.idTest = idTest;
          this.cerosKatzService.postCerosKatz(this.unosKatz).subscribe(
            (response) => {
              console.log("Nota agregada correctamente");
            },(error) => {
              console.log("Ocurrio un error al agregar la nota");
            }
          )
        }
      }
    });
  }

  agregarNota(index: number): void {
    this.incisos[index].mostrarNota = true;
  }

  cerrarNota(inciso: any): void {
    inciso.mostrarNota = false;
    inciso.nota = '';
  }

  abrirModal() {
    const dialogRef = this.dialog.open(ResultadoIndiceComponent, {
      data: {
        resultado: this.testKatz.resultado,
        calificacion: this.testKatz.calificacion,
        descripcion: this.descripcionCalif
      }
    });
    dialogRef.afterClosed().subscribe(() => {
      this.redirigir();
    });
  }

  redirigir() {
    this.location.back();
  }

  operaciones(){
    this.obtenerFecha();
    this.calcularResultado();
    this.registrarTestKatz();
    this.abrirModal();
  }

}
