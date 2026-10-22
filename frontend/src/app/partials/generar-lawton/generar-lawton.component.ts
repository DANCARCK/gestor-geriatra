import { Component, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { FolioIndiceLawtonComponent } from 'src/app/modals/indice-lawton/folio-indice-lawton/folio-indice-lawton.component';
import { HistorialLawtonComponent } from 'src/app/modals/indice-lawton/historial-lawton/historial-lawton.component';
import { NuevoIndiceLawtonComponent } from 'src/app/modals/indice-lawton/nuevo-indice-lawton/nuevo-indice-lawton.component';
import { AuthService } from 'src/app/services/auth.service';

@Component({
  selector: 'app-generar-lawton',
  templateUrl: './generar-lawton.component.html',
  styleUrls: ['./generar-lawton.component.css']
})
export class GenerarLawtonComponent implements OnInit{
  constructor(
    private router: Router,
    public dialog: MatDialog,
    private authService: AuthService,
  ){}

  ngOnInit(): void {
    if (!this.authService.isAuthenticated()) {
      console.log("Usuario NO Autenticado")
      this.router.navigate(["login"])
    }
  }

  public historialLawton(){
    const dialogRef = this.dialog.open(HistorialLawtonComponent, {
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

  public nuevoIndiceLawton() {
    const dialogRef = this.dialog.open(NuevoIndiceLawtonComponent, {
      height: '308px',
      width: '358px'
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result && result.indiceCreate) {
        console.log('Índice Lawton creado');
      } else {
        console.log('Índice Lawton no creado');
      }
    });
  }

  public folioIndiceLawton() {
    const dialogRef = this.dialog.open(FolioIndiceLawtonComponent, {
      height: '308px',
      width: '358px'
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result && result.indiceCreate) {
        console.log('Índice Lawton creado');
      } else {
        console.log('Índice Lawton no creado');
      }
    });
  }

}
