import { Location } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from 'src/app/services/auth.service';
import { TestKatzService } from 'src/app/services/indice-katz/test-katz.service';
import { ChartDataset, ChartOptions } from 'chart.js'; // Corregir la importación

@Component({
  selector: 'app-historico-katz',
  templateUrl: './historico-katz.component.html',
  styleUrls: ['./historico-katz.component.css']
})
export class HistoricoKatzComponent implements OnInit {
  idPaciente: string = "";
  katzTests: any[] = [];

  // Datos de la gráfica
  public lineChartData: ChartDataset[] = [
    {
      data: [], // Los datos de las calificaciones
      label: 'Calificación del Paciente',
      borderColor: '#5AA454',
      fill: false
    }
  ];

  public lineChartLabels: string[] = []; // Las fechas que se usarán como etiquetas
  public lineChartOptions: ChartOptions = {
    responsive: true,
    scales: {
      x: {
        title: {
          display: true,
          text: 'Fecha'
        }
      },
      y: {
        title: {
          display: true,
          text: 'Calificación'
        },
        max: 0,
        min: 6,
      }
    }
  };

  constructor(
    private router: Router,
    private location: Location,
    private authService: AuthService,
    public activatedRoute: ActivatedRoute,
    private testKatzService: TestKatzService,
  ){}

  ngOnInit(): void {
    if (!this.authService.isAuthenticated()) {
      console.log("Usuario NO Autenticado")
      this.router.navigate(["login"])
    }
    if(this.activatedRoute.snapshot.params['idPaciente'] != undefined){
      this.idPaciente = this.activatedRoute.snapshot.params['idPaciente'];
      this.obtenerListaTest(this.idPaciente);
    }
  }

  obtenerListaTest(idPaciente: string){
    this.testKatzService.getTestKatzByIdPaciente(idPaciente).subscribe(
      (response) => {
        this.katzTests = response;
        this.prepareChartData();
      }, (error) => {
        console.log("Error al obtener los test del paciente");
      }
    )
  }

  // Preparar los datos para la gráfica
  prepareChartData() {
    const calificacionesMap: { [key: string]: number } = { 'A': 6, 'B': 5, 'C': 4, 'D': 3, 'E': 2, 'F': 1 };

    this.lineChartData[0].data = []; // Limpiar los datos anteriores
    this.lineChartLabels = []; // Limpiar las etiquetas de las fechas

    this.katzTests.forEach(item => {
      const formattedDate = new Date(item.fechaCreacion).toLocaleDateString('es-ES'); // Formato de fecha
      this.lineChartLabels.push(formattedDate);

      const calificacionValue = calificacionesMap[item.calificacion as keyof typeof calificacionesMap];

      if (calificacionValue !== undefined) {
        this.lineChartData[0].data.push(calificacionValue);
      } else {
        // Si la calificación no es válida, podrías manejarlo de alguna manera, por ejemplo:
        console.warn(`Calificación no válida: ${item.calificacion}`);
      }
    });
  }

}
