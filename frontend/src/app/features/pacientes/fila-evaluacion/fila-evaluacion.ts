import { Component, input, output } from '@angular/core';
import { Icono } from '../../../shared/icono/icono';
import { Evaluacion } from '../evaluaciones';
import { VistaTest } from '../tests.service';

@Component({
  selector: 'app-fila-evaluacion',
  imports: [Icono],
  host: { style: 'display: block' },
  templateUrl: './fila-evaluacion.html',
  styleUrl: './fila-evaluacion.css',
})
export class FilaEvaluacion {
  readonly evaluacion = input.required<Evaluacion>();
  readonly deshabilitada = input(false);
  readonly abrir = output<VistaTest>();
}
