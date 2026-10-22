import { Location } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ChartDataset, ChartOptions } from 'chart.js';
import { AuthService } from 'src/app/services/auth.service';
import { TestLawtonService } from 'src/app/services/indice-lawton/test-lawton.service';

@Component({
  selector: 'app-historico-lawton',
  templateUrl: './historico-lawton.component.html',
  styleUrls: ['./historico-lawton.component.css']
})
export class HistoricoLawtonComponent implements OnInit{
  idPaciente: string = "";
  lawtonTests: any[] = [];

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
          text: 'Resultado'
        },
        max: 0,
        min: 8,
      }
    }
  };


constructor(
  private router: Router,
  private location: Location,
  private authService: AuthService,
  public activatedRoute: ActivatedRoute,
  private testLawtonService: TestLawtonService,
) {}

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
  this.testLawtonService.getTestLawtonByIdPaciente(idPaciente).subscribe(
    (response) => {
      this.lawtonTests = response;
      this.prepareChartData();
    }, (error) => {
      console.log("Error al obtener los test del paciente");
    }
  )
}

// Preparar los datos para la gráfica
prepareChartData() {
  const resultadosMap: { [key: string]: number } = { '8': 8, '7': 7, '6': 6, '5': 5, '4': 4, '3': 3, '2': 2, '1': 1 };

  this.lineChartData[0].data = []; // Limpiar los datos anteriores
  this.lineChartLabels = []; // Limpiar las etiquetas de las fechas

  this.lawtonTests.forEach(item => {
    const formattedDate = new Date(item.fechaCreacion).toLocaleDateString('es-ES'); // Formato de fecha
    this.lineChartLabels.push(formattedDate);

    const calificacionValue = resultadosMap[item.resultado as keyof typeof resultadosMap];

    if (calificacionValue !== undefined) {
      this.lineChartData[0].data.push(calificacionValue);
    } else {
      console.warn(`Resultado no válida: ${item.calificacion}`);
    }
  });
}

}
