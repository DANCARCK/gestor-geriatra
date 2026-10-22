import { Component, OnInit } from '@angular/core';
import { MatDialogRef } from '@angular/material/dialog';
import { ToastrService } from 'ngx-toastr';
import { TestKatzService } from 'src/app/services/indice-katz/test-katz.service';

@Component({
  selector: 'app-historial',
  templateUrl: './historial.component.html',
  styleUrls: ['./historial.component.css']
})
export class HistorialComponent implements OnInit {
  idPaciente: string = "";

  constructor(
    private toast: ToastrService,
    private testKatzService: TestKatzService,
    private dialogRef: MatDialogRef<HistorialComponent>
  ) {}

  validarIdPaciente(idPaciente: string){
    this.testKatzService.validarTestKatzByIdPaciente(idPaciente).subscribe(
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
    window.location.href = `historico-Katz/${idPaciente}`;
  }

  public cerrar_modal() {
    this.dialogRef.close({ indiceCreate: false });
  }

  ngOnInit(): void {

  }
}
