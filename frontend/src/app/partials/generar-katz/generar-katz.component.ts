import { Component, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { FolioIndiceComponent } from 'src/app/modals/indice-katz/folio-indice/folio-indice.component';
import { HistorialComponent } from 'src/app/modals/indice-katz/historial/historial.component';
import { NuevoIndiceComponent } from 'src/app/modals/indice-katz/nuevo-indice/nuevo-indice.component';
import { AuthService } from 'src/app/services/auth.service';

@Component({
  selector: 'app-generar-katz',
  templateUrl: './generar-katz.component.html',
  styleUrls: ['./generar-katz.component.css']
})
export class GenerarKatzComponent implements OnInit{

  constructor(
    private router: Router,
    public dialog: MatDialog,
    private authService: AuthService,
  ){}

  ngOnInit(): void {

  }

  public historial(){
    const dialogRef = this.dialog.open(HistorialComponent, {
      height: '308px',
      width: '358px'
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result && result.indiceCreate) {
        console.log('Historial Encontrado');
      } else {
        console.log('Historial NO Encontrado');
      }
    });
  }

  public nuevoIndice() {
    const dialogRef = this.dialog.open(NuevoIndiceComponent, {
      height: '308px',
      width: '358px'
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result && result.indiceCreate) {
        console.log('Índice creado');
      } else {
        console.log('Índice no creado');
      }
    });
  }

  public folioIndice() {
    const dialogRef = this.dialog.open(FolioIndiceComponent, {
      height: '308px',
      width: '358px'
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result && result.indiceCreate) {
        console.log('Índice creado');
      } else {
        console.log('Índice no creado');
      }
    });
  }
}
