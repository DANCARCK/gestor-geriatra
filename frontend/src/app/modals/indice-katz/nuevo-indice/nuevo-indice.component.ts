import { Component, OnInit } from '@angular/core';
import { MatDialogRef } from '@angular/material/dialog';
import { TestKatzService } from 'src/app/services/indice-katz/test-katz.service';

@Component({
  selector: 'app-nuevo-indice',
  templateUrl: './nuevo-indice.component.html',
  styleUrls: ['./nuevo-indice.component.css']
})
export class NuevoIndiceComponent implements OnInit {
  idPaciente: string = '';
  mostrarModal: boolean = false;

  constructor(
    private testKatzService: TestKatzService,
    private dialogRef: MatDialogRef<NuevoIndiceComponent>
  ) {}

  generarFolioAleatorio(): void {
    const folioAleatorio = Math.floor(Math.random() * 90000000) + 10000000;
    const probarFolioGenerado = folioAleatorio.toString();
    // Se valida que el folio generado aleatoriamente no exista en la base de datos
    this.testKatzService.validarTestKatzByIdPaciente(probarFolioGenerado).subscribe(
        (response: { exists: boolean }) => {
            if (response.exists) {
                this.generarFolioAleatorio();
            } else {
                this.idPaciente = probarFolioGenerado;
            }
        },
        (error) => {
            console.error('Error al validar el folio:', error);
        }
    );
  }

  redirectToService() {
    window.location.href = `indice-Katz/${this.idPaciente}`;
  }

  public cerrar_modal() {
    this.dialogRef.close({ indiceCreate: false });
  }

  ngOnInit(): void {
    this.generarFolioAleatorio();
  }

}
