import { Location } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { ResultadoIndiceLawtonComponent } from 'src/app/modals/indice-lawton/resultado-indice-lawton/resultado-indice-lawton.component';
import { AuthService } from 'src/app/services/auth.service';
import { CerosLawtonService } from 'src/app/services/indice-lawton/ceros-lawton.service';
import { TestLawtonService } from 'src/app/services/indice-lawton/test-lawton.service';
import { UnosLawtonService } from 'src/app/services/indice-lawton/unos-lawton.service';

@Component({
  selector: 'app-indice-lawton',
  templateUrl: './indice-lawton.component.html',
  styleUrls: ['./indice-lawton.component.css']
})
export class IndiceLawtonComponent implements OnInit {
  testLawton: any = {};
  cerosLawton: any = {};
  unosLawton: any = {};
  idTest: number = 0;

  incisos = [
    {
      titulo: '1) Capacidad de usar teléfono',
      descripcion: 'Si: Lo opera por iniciativa propia, lo marca sin problemas',
      descripcion1: 'Si: Marca sólo unos cuantos números bien conocidos',
      descripcion2: 'Si: Contesta el teléfono pero no llama',
      descripcion3: 'No: No usa el telefono',
      respuesta: true,
      nota: '',
      mostrarNota: false
    },
    {
      titulo: '2) Transporte',
      descripcion: 'Si: Se transporta solo/a.',
      descripcion1: 'Si: Se transporta solo/a, únicamente en taxi pero no puede usar otros recursos.',
      descripcion2: 'Si: Viaja en transporte colectivo acompañado',
      descripcion3: 'No: Viaja en taxi o auto acompañado',
      descripcion4: 'No: No sale',
      respuesta: true,
      nota: '',
      mostrarNota: false
    },
    {
      titulo: '3) Medicacion',
      descripcion: 'Si: Es capaz de tomarla en su hora y dosis correctas.',
      descripcion1: 'No: Se hace responsable sólo si le preparan por adelantado.',
      descripcion2: 'No: Es incapaz de hacerse cargo.',
      respuesta: true,
      nota: '',
      mostrarNota: false
    },
    {
      titulo: '4) Finanzas',
      descripcion: 'Si: Maneja sus asuntos independientemente.',
      descripcion1: 'No: Sólo puede manejar lo necesario para pequeñas compras.',
      descripcion2: 'No: Es incapaz de manejar su dinero.',
      respuesta: true,
      nota: '',
      mostrarNota: false
    },
    {
      titulo: '5) Compras',
      descripcion: 'Si: Vigila sus necesidades independientemente.',
      descripcion1: 'No: Hace independientemente sólo pequeñas compras.',
      descripcion2: 'No: Necesita compañia para cualquier compra.',
      descripcion3: 'No: Incapaz de hacer cualquier compra.',
      respuesta: true,
      nota: '',
      mostrarNota: false
    },
    {
      titulo: '6) Cocina',
      descripcion: 'Si: Planea, prepara y sirve los alimentos correctamente.',
      descripcion1: 'No: Prepara los alimentos sólo si se le provee lo necesario.',
      descripcion2: 'No: Caliente, sirve y prepara pero no lleva una dieta adecuada.',
      descripcion3: 'No: Necesita que le preparen los alimentos',
      respuesta: true,
      nota: '',
      mostrarNota: false
    },
    {
      titulo: '7) Cuidado del hogar',
      descripcion: 'Si: Mantiene la casa solo con ayuda mínima.',
      descripcion1: 'Si: Efectúa diariamente trabajo ligero eficientemente.',
      descripcion2: 'Si: Efectúa diariamente trabajo ligero sin eficiencia.',
      descripcion3: 'No: Necesita ayuda en todas las actividades.',
      descripcion4: 'No: No participa.',
      respuesta: true,
      nota: '',
      mostrarNota: false
    },
    {
      titulo: '8) Lavandería',
      descripcion: 'Si: Se ocupa de su ropa independientemente.',
      descripcion1: 'Si: Lava sólo cosas pequeñas.',
      descripcion2: 'No: Todos se le tienen que lavar.',
      respuesta: true,
      nota: '',
      mostrarNota: false
    },
  ];

  constructor(
    private router: Router,
    private dialog: MatDialog,
    private location: Location,
    private toast: ToastrService,
    private authService: AuthService,
    public activatedRoute: ActivatedRoute,
    private testLawtonService: TestLawtonService,
    private cerosLawtonService: CerosLawtonService,
    private unosLawtonService: UnosLawtonService
  ) {}

  ngOnInit(): void {
    if (!this.authService.isAuthenticated()) {
      console.log("Usuario NO Autenticado")
      this.router.navigate(["login"])
    }
    if(this.activatedRoute.snapshot.params['idPaciente'] != undefined){
      this.testLawton = this.testLawtonService.esquemaTestLawton();
      this.unosLawton = this.unosLawtonService.esquemaUnosLawton();
      this.cerosLawton = this.cerosLawtonService.esquemaCerosLawton();
      this.testLawton.idPaciente = this.activatedRoute.snapshot.params['idPaciente'];
    }
  }

  calcularResultado() {
    const suma = this.incisos.reduce((acc, inciso) => acc + (inciso.respuesta ? 1 : 0), 0);
    this.testLawton.resultado = suma;
  }

  obtenerFecha(): void {
    const ahora = new Date();
    const anio = ahora.getFullYear();
    const mes = String(ahora.getMonth() + 1).padStart(2, '0');
    const dia = String(ahora.getDate()).padStart(2, '0');
    this.testLawton.fechaCreacion = `${anio}-${mes}-${dia}`;
  }

  registrarTestLawton(){
    this.testLawtonService.postTestLawton(this.testLawton).subscribe(
      (response) => {
        this.idTest = response.idTest;
        this.validarNota(this.idTest);
        this.toast.success("¡Registro exitoso!", "Indice Lawton registrado con exito");
      }, (error) => {
        this.toast.error("¡Hubo un problema!", "Falla al registrar el indice Lawton");
      }
     )
  }

  validarNota(idTest: number){
    this.incisos.forEach((inciso, index) => {
      if (inciso.nota !== "") {
        if (inciso.respuesta) {
          this.unosLawton.posicion = index + 1;
          this.unosLawton.nota = inciso.nota;
          this.unosLawton.idTest = idTest;
          this.unosLawtonService.postUnosLawton(this.unosLawton).subscribe(
            (response) => {
              console.log("Nota agregada correctamente");
            },(error) => {
              console.log("Ocurrio un error al agregar la nota");
            }
          )
        } else {
          this.cerosLawton.posicion = index + 1;
          this.cerosLawton.nota = inciso.nota;
          this.cerosLawton.idTest = idTest;
          this.cerosLawtonService.postCerosLawton(this.cerosLawton).subscribe(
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
    const dialogRef = this.dialog.open(ResultadoIndiceLawtonComponent, {
      data: {
        resultado: this.testLawton.resultado,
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
    this.registrarTestLawton();
    this.abrirModal();
  }

}
