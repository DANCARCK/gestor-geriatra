import { Component, OnInit } from '@angular/core';
import { MatDialogRef } from '@angular/material/dialog';
import { TestLawtonService } from 'src/app/services/indice-lawton/test-lawton.service';

@Component({
  selector: 'app-nuevo-indice-lawton',
  templateUrl: './nuevo-indice-lawton.component.html',
  styleUrls: ['./nuevo-indice-lawton.component.css']
})
export class NuevoIndiceLawtonComponent implements OnInit{
  idPaciente: string = '';
  mostrarModal: boolean = false;

  constructor(
    private testLawtonService: TestLawtonService,
    private dialogRef: MatDialogRef<NuevoIndiceLawtonComponent>
  ) {}

  generarFolioAleatorio(): void {
    const folioAleatorio = Math.floor(Math.random() * 90000000) + 10000000;
    const probarFolioGenerado = folioAleatorio.toString();
    // Se valida que el folio generado aleatoriamente no exista en la base de datos
    this.testLawtonService.validarTestLawtonByIdPaciente(probarFolioGenerado).subscribe(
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
    window.location.href = `indice-Lawton/${this.idPaciente}`;
  }

  public cerrar_modal() {
    this.dialogRef.close({ indiceCreate: false });
  }

  ngOnInit(): void {
    this.generarFolioAleatorio();
  }
}
