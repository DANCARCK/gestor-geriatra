import { Location } from '@angular/common';
import { Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';

@Component({
  selector: 'app-resultado-indice-lawton',
  templateUrl: './resultado-indice-lawton.component.html',
  styleUrls: ['./resultado-indice-lawton.component.css']
})
export class ResultadoIndiceLawtonComponent {
  constructor(
    private location: Location,
    public dialogRef: MatDialogRef<ResultadoIndiceLawtonComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { resultado: string; calificacion: string, descripcion: string }
  ) {}

  cerrar(): void {
    this.dialogRef.close();
    this.location.back();
  }


}
