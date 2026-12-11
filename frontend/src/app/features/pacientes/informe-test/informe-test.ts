import { DatePipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { descripcionDeFila, formatearResultado } from '../informe-paciente/resumen-informe';
import { TestInforme } from '../informes.service';

@Component({
  selector: 'app-informe-test',
  imports: [DatePipe],
  host: { style: 'display: block' },
  templateUrl: './informe-test.html',
  styleUrl: './informe-test.css',
})
export class InformeTest {
  readonly test = input.required<TestInforme>();

  protected readonly filas = computed(() =>
    this.test().historial.map((fila) => ({
      idTest: fila.idTest,
      fecha: fila.fechaCreacion,
      resultado: formatearResultado(fila),
      descripcion: descripcionDeFila(fila),
    })),
  );
}
