import { Component, OnInit, ViewChild } from '@angular/core';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';
import { Router } from '@angular/router';
import { AuthService } from 'src/app/services/auth.service';
import { PacienteService } from 'src/app/services/paciente.service';
import { TestsAccesoService, TipoTest } from 'src/app/services/tests-acceso.service';
import { ErrorsService } from 'src/app/services/tools/errors.service';
import { HttpErrorResponse } from '@angular/common/http';

export interface PacienteRow {
  folioPaciente: string;
  nombre: string;
  apellidos: string;
  edad: number;
}

@Component({
  selector: 'app-home-screen',
  templateUrl: './home-screen.component.html',
  styleUrls: ['./home-screen.component.css']
})
export class HomeScreenComponent implements OnInit {

  nombreGeriatra: string = "Doctor";

  displayedColumns: string[] = ['folio', 'nombre', 'apellidos', 'edad', 'acciones'];
  dataSource: MatTableDataSource<PacienteRow> = new MatTableDataSource<PacienteRow>([]);

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  // KPIs
  totalPacientes = 0;
  edadPromedio = 0;
  informesMes = 0;
  pendientes = 0;

  constructor(
    private router: Router,
    private authService: AuthService,
    private pacienteService: PacienteService,
    private testsAccesoService: TestsAccesoService,
    private errorService: ErrorsService
  ) {}

  ngOnInit(): void {
    this.cargarGeriatra();       // ← corregido
    this.cargarPacientes();      // ← corregido
  }

  cargarGeriatra() {
    // Tu AuthService NO tiene métodos de usuario
    // Dejamos nombre estático hasta que me envíes tu AuthService real:
    this.nombreGeriatra = "Geriatra";
  }

  cargarPacientes() {
    this.pacienteService.getPacientes().subscribe({
      next: (rows: any[]) => {
        const data: PacienteRow[] = rows.map(r => ({
          folioPaciente: r.folioPaciente,
          nombre: r.nombre,
          apellidos: r.apellidos,
          edad: Number(r.edad)
        }));

        this.dataSource.data = data;
        this.dataSource.sort = this.sort;
        this.dataSource.paginator = this.paginator;

        // KPIs
        this.totalPacientes = data.length;
        this.edadPromedio = data.length
          ? Math.round(data.reduce((acc, x) => acc + x.edad, 0) / data.length)
          : 0;

        this.informesMes = Math.min(5, data.length);
        this.pendientes = Math.max(0, data.length - 1);
      },
      error: (err: any) => {
        console.error("Error cargando pacientes:", err);
      }
    });
  }

  filtrar(event: any) {
    this.dataSource.filter = event.target.value.trim().toLowerCase();
  }

  verHistorico(folio: string) {
    this.router.navigate([`/historico-Katz/${folio}`]);
  }

  verIndiceKatz(folio: string) {
    this.abrirTest('katz', folio);
  }

  verIndiceLawton(folio: string) {
    this.abrirTest('lawton', folio);
  }

  // El backend pide el codigo de acceso al gateway de tests y devuelve la URL del shell
  private abrirTest(tipoTest: TipoTest, folio: string) {
    this.testsAccesoService.getUrlAcceso(tipoTest, folio).subscribe({
      next: ({ url }) => {
        window.location.href = url;
      },
      error: (e: HttpErrorResponse) => {
        this.errorService.msgError(e);
      }
    });
  }

  verInformeGeriatrico(folio: string) {
    this.router.navigate(['/informe-geriatrico', folio]);
  }
}
