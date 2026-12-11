import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { mensajeDeError } from '../../../core/errores/mensaje-error';
import { Alerta } from '../../../shared/alerta/alerta';
import { Buscador } from '../../../shared/buscador/buscador';
import { Encabezado } from '../../../shared/encabezado/encabezado';
import { EstadoVacio } from '../../../shared/estado-vacio/estado-vacio';
import { Icono } from '../../../shared/icono/icono';
import { coincide } from '../../../shared/utilidades/busqueda';
import { DatosPaciente } from '../datos-paciente/datos-paciente';
import { FilaEvaluacion } from '../fila-evaluacion/fila-evaluacion';
import { Paciente, PacientesService } from '../pacientes.service';
import { ResumenTest, TestsService, TipoTest, VistaTest } from '../tests.service';

@Component({
  selector: 'app-detalle-paciente',
  imports: [Alerta, Buscador, DatosPaciente, Encabezado, EstadoVacio, FilaEvaluacion, Icono, RouterLink],
  templateUrl: './detalle-paciente.html',
  styleUrl: './detalle-paciente.css',
})
export class DetallePaciente implements OnInit {
  private readonly ruta = inject(ActivatedRoute);
  private readonly pacientes = inject(PacientesService);
  private readonly serviciosTests = inject(TestsService);
  private folioPaciente = '';

  protected readonly paciente = signal<Paciente | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly abriendo = signal(false);
  protected readonly busqueda = signal('');
  protected readonly evaluaciones = signal<ResumenTest[]>([]);
  protected readonly cargandoTests = signal(false);
  protected readonly errorTests = signal<string | null>(null);
  protected readonly visibles = computed(() =>
    this.evaluaciones().filter((evaluacion) => coincide(this.busqueda(), evaluacion.nombre, evaluacion.tipoTest)),
  );
  protected readonly titulo = computed(() => {
    const actual = this.paciente();
    return actual === null ? 'Paciente' : `${actual.nombre} ${actual.apellidos}`;
  });

  ngOnInit(): void {
    this.folioPaciente = this.ruta.snapshot.paramMap.get('folioPaciente') ?? '';
    this.pacientes.obtener(this.folioPaciente).subscribe({
      next: (paciente) => {
        this.paciente.set(paciente);
        this.cargarTests();
      },
      error: (error: unknown) =>
        this.error.set(error instanceof HttpErrorResponse && error.status === 404 ? 'Paciente no encontrado' : mensajeDeError(error)),
    });
  }

  /** Los tests salen del gateway (catálogo + último resultado del paciente); aquí no hay lista escrita. */
  protected cargarTests(): void {
    this.cargandoTests.set(true);
    this.errorTests.set(null);
    this.serviciosTests
      .resumen(this.folioPaciente)
      .pipe(finalize(() => this.cargandoTests.set(false)))
      .subscribe({
        next: ({ tests }) => this.evaluaciones.set(tests),
        error: (error: unknown) => this.errorTests.set(mensajeDeError(error)),
      });
  }

  protected abrirTest(tipo: TipoTest, vista: VistaTest): void {
    if (this.abriendo()) {
      return;
    }
    this.error.set(null);
    const ventana = window.open('about:blank', '_blank');
    if (ventana === null) {
      this.error.set('El navegador bloqueó la ventana. Permite las ventanas emergentes para este sitio e inténtalo de nuevo');
      return;
    }
    ventana.opener = null;
    this.abriendo.set(true);
    this.serviciosTests
      .abrir(tipo, this.folioPaciente, vista)
      .pipe(finalize(() => this.abriendo.set(false)))
      .subscribe({
        next: ({ url }) => (ventana.location.href = url),
        error: (error: unknown) => {
          ventana.close();
          this.error.set(mensajeDeError(error));
        },
      });
  }
}
