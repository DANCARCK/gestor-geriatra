import { DatePipe } from '@angular/common';
import { Component, computed, input, output } from '@angular/core';
import { Icono } from '../../../shared/icono/icono';
import { ResumenTest, VistaTest } from '../tests.service';

@Component({
  selector: 'app-fila-evaluacion',
  imports: [DatePipe, Icono],
  host: { style: 'display: block' },
  templateUrl: './fila-evaluacion.html',
  styleUrl: './fila-evaluacion.css',
})
export class FilaEvaluacion {
  readonly evaluacion = input.required<ResumenTest>();
  readonly deshabilitada = input(false);
  readonly abrir = output<VistaTest>();

  protected readonly noDisponible = computed(() => this.evaluacion().estado === 'no_disponible');
  protected readonly sinRegistros = computed(() => this.evaluacion().estado === 'sin_registros');
}
