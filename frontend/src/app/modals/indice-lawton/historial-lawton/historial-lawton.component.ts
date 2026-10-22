import { Component, OnInit } from '@angular/core';
import { MatDialogRef } from '@angular/material/dialog';
import { ToastrService } from 'ngx-toastr';
import { TestLawtonService } from 'src/app/services/indice-lawton/test-lawton.service';

@Component({
  selector: 'app-historial-lawton',
  templateUrl: './historial-lawton.component.html',
  styleUrls: ['./historial-lawton.component.css']
})
export class HistorialLawtonComponent implements OnInit{
  idPaciente: string = "";

  constructor(
    private toast: ToastrService,
    private testLawtonService: TestLawtonService,
    private dialogRef: MatDialogRef<HistorialLawtonComponent>
  ) {}

  validarIdPaciente(idPaciente: string){
    this.testLawtonService.validarTestLawtonByIdPaciente(idPaciente).subscribe(
      (response: { exists: boolean }) => {
          if (response.exists) {
            this.redirectToService(idPaciente);
          } else {
            this.toast.error("No se encontró ningun paciente con ese folio", "Folio Incorrecto");
          }
      },
      (error) => {
          console.error('Error al validar el folio:', error);
      }
  );
  }

  redirectToService(idPaciente: string) {
    window.location.href = `historico-Lawton/${idPaciente}`;
  }

  public cerrar_modal() {
    this.dialogRef.close({ indiceCreate: false });
  }

  ngOnInit(): void {

  }
}
