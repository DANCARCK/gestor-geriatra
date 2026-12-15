import { DatePipe } from '@angular/common';
import { Component, OnInit, WritableSignal, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { finalize } from 'rxjs';
import { mensajeDeError } from '../../../core/errores/mensaje-error';
import { Alerta } from '../../../shared/alerta/alerta';
import { Encabezado } from '../../../shared/encabezado/encabezado';
import { EstadoVacio } from '../../../shared/estado-vacio/estado-vacio';
import { Icono } from '../../../shared/icono/icono';
import { InformeTest } from '../informe-test/informe-test';
import { Informe, InformesService, TestInforme } from '../informes.service';
import { TipoTest } from '../tests.service';
import { descripcionDeFila, diferenciaConAnterior, formatearDiferencia, formatearResultado } from './resumen-informe';

interface FilaResumen {
  tipoTest: TipoTest;
  nombre: string;
  fecha: string;
  resultado: string;
  interpretacion: string;
  cambio: string;
}

function tieneRegistros(test: TestInforme): boolean {
  return test.estado === 'con_registros' && test.historial.length > 0;
}

function filaDeResumen(test: TestInforme): FilaResumen {
  const [ultimo] = test.historial;
  return {
    tipoTest: test.tipoTest,
    nombre: test.nombre,
    fecha: ultimo.fechaCreacion,
    resultado: formatearResultado(ultimo),
    interpretacion: descripcionDeFila(ultimo),
    cambio: formatearDiferencia(diferenciaConAnterior(test.historial)),
  };
}

@Component({
  selector: 'app-informe-paciente',
  imports: [Alerta, DatePipe, Encabezado, EstadoVacio, Icono, InformeTest],
  templateUrl: './informe-paciente.html',
  styleUrl: './informe-paciente.css',
})
export class InformePaciente implements OnInit {
  private readonly informes = inject(InformesService);
  private readonly folioPaciente = inject(ActivatedRoute).snapshot.paramMap.get('folioPaciente') ?? '';

  protected readonly rutaPaciente = `/pacientes/${encodeURIComponent(this.folioPaciente)}`;
  protected readonly informe = signal<Informe | null>(null);
  protected readonly cargando = signal(false);
  protected readonly actualizando = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly testsConRegistros = computed<TestInforme[]>(() => (this.informe()?.tests ?? []).filter(tieneRegistros));
  protected readonly resumen = computed<FilaResumen[]>(() => this.testsConRegistros().map(filaDeResumen));
  private readonly noConsultados = computed(() => (this.informe()?.tests ?? []).filter((test) => test.estado === 'no_disponible').length);
  /** Solo si algún servicio no respondió: no se puede afirmar que no hay registros de un test que no se consultó. */
  protected readonly avisoIncompleto = computed<string | null>(() => {
    const noConsultados = this.noConsultados();
    if (noConsultados === 0) {
      return null;
    }
    const evaluaciones = noConsultados === 1 ? '1 evaluación no se pudo consultar' : `${noConsultados} evaluaciones no se pudieron consultar`;
    return `${evaluaciones}. Actualiza el informe para intentarlo de nuevo.`;
  });
  /** Cierre del informe cuando se consultaron todos los tests y se mostraron los que tienen registros. */
  protected readonly notaFinal = computed<string | null>(() =>
    this.testsConRegistros().length > 0 && this.noConsultados() === 0
      ? 'Informe completado, no hay registro de otros tests realizados'
      : null,
  );

  ngOnInit(): void {
    this.cargar();
  }

  protected cargar(): void {
    this.solicitar(this.cargando);
  }

  protected actualizar(): void {
    if (this.actualizando()) {
      return;
    }
    this.solicitar(this.actualizando);
  }

  protected imprimir(): void {
    window.print();
  }

  private solicitar(ocupado: WritableSignal<boolean>): void {
    ocupado.set(true);
    this.error.set(null);
    this.informes
      .obtener(this.folioPaciente)
      .pipe(finalize(() => ocupado.set(false)))
      .subscribe({
        next: (informe) => this.informe.set(informe),
        error: (error: unknown) => this.error.set(mensajeDeError(error)),
      });
  }
}
