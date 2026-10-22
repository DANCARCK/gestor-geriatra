import { Location } from '@angular/common';
import { Component, Inject  } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';

@Component({
  selector: 'app-resultado-indice',
  templateUrl: './resultado-indice.component.html',
  styleUrls: ['./resultado-indice.component.css']
})
export class ResultadoIndiceComponent {
  constructor(
    private location: Location,
    public dialogRef: MatDialogRef<ResultadoIndiceComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { resultado: string; calificacion: string, descripcion: string }
  ) {}

  cerrar(): void {
    this.dialogRef.close();
    this.location.back();
  }


}
