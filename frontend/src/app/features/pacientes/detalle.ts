import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { finalize } from 'rxjs';
import { mensajeDeError } from '../../core/errores/mensaje-error';
import { Encabezado } from '../../shared/encabezado';
import { Icono } from '../../shared/icono';
import { Paciente, PacientesService } from './pacientes.service';
import { TestsService, TipoTest } from './tests.service';

const TESTS: { tipo: TipoTest; nombre: string; descripcion: string }[] = [
  { tipo: 'katz', nombre: 'Katz', descripcion: 'Actividades básicas de la vida diaria' },
  { tipo: 'lawton', nombre: 'Lawton', descripcion: 'Actividades instrumentales de la vida diaria' },
  { tipo: 'sppb', nombre: 'SPPB', descripcion: 'Equilibrio, marcha y fuerza de piernas' },
  { tipo: 'minicog', nombre: 'MiniCog', descripcion: 'Tamizaje breve de deterioro cognitivo' },
  { tipo: 'mmse', nombre: 'MMSE', descripcion: 'Evaluación cognitiva Mini-Mental' },
];

@Component({
  selector: 'app-detalle-paciente',
  imports: [DatePipe, Encabezado, Icono],
  styles: `
    .seccion {
      margin-top: 0.75rem;
    }

    .tests {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(14rem, 1fr));
      gap: 0.75rem;
    }

    .test {
      position: relative;
      display: grid;
      gap: 0.25rem;
      padding: 1rem 3rem 1rem 1.125rem;
      font: inherit;
      color: inherit;
      text-align: left;
      background: var(--superficie);
      border: 1px solid var(--borde);
      border-radius: var(--r-lista);
      cursor: pointer;
      transition:
        border-color 0.15s ease,
        box-shadow 0.15s ease;
    }

    .test:hover:not(:disabled) {
      border-color: var(--azul);
      box-shadow: 0 0 0 1px var(--azul);
    }

    .test:disabled {
      cursor: progress;
      opacity: 0.6;
    }

    .test-nombre {
      font-size: 1.0625rem;
      font-weight: 700;
      color: var(--azul);
    }

    .test-descripcion {
      font-size: 0.875rem;
      color: var(--texto-2);
    }

    .test-icono {
      position: absolute;
      top: 1rem;
      right: 1rem;
      color: var(--texto-3);
    }
  `,
  template: `
    <app-encabezado [titulo]="titulo()" [subtitulo]="subtitulo()" volverA="/pacientes" etiquetaVolver="Pacientes" />
    <section class="pagina">
      @if (error(); as mensaje) {
        <p role="alert" class="alerta alerta-error"><app-icono nombre="alerta" />{{ mensaje }}</p>
      }
      @if (paciente(); as actual) {
        <dl class="grupo">
          <div class="fila-dato">
            <dt>Fecha de nacimiento</dt>
            <dd>{{ actual.fechaNacimiento | date: 'd MMMM y' }}</dd>
          </div>
          <div class="fila-dato">
            <dt>Edad</dt>
            <dd>{{ actual.edad }} años</dd>
          </div>
          <div class="fila-dato">
            <dt>Sexo</dt>
            <dd class="capitalizar">{{ actual.sexo }}</dd>
          </div>
          <div class="fila-dato">
            <dt>Folio</dt>
            <dd>{{ actual.folioPaciente }}</dd>
          </div>
        </dl>

        <div>
          <h2 class="seccion">Evaluaciones geriátricas</h2>
          <p class="meta">Cada evaluación se abre en una pestaña nueva.</p>
        </div>
        <div class="tests">
          @for (test of tests; track test.tipo) {
            <button type="button" class="test" [disabled]="abriendo()" (click)="abrirTest(test.tipo)">
              <span class="test-nombre">{{ test.nombre }}</span>
              <span class="test-descripcion">{{ test.descripcion }}</span>
              <app-icono class="test-icono" nombre="externo" [tamano]="18" />
            </button>
          }
        </div>
      }
    </section>
  `,
})
export class Detalle implements OnInit {
  private readonly ruta = inject(ActivatedRoute);
  private readonly pacientes = inject(PacientesService);
  private readonly serviciosTests = inject(TestsService);
  private folioPaciente = '';

  protected readonly tests = TESTS;
  protected readonly paciente = signal<Paciente | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly abriendo = signal(false);
  protected readonly titulo = computed(() => {
    const actual = this.paciente();
    return actual === null ? 'Paciente' : `${actual.nombre} ${actual.apellidos}`;
  });
  protected readonly subtitulo = computed(() => {
    const actual = this.paciente();
    return actual === null ? '' : `${actual.edad} años, ${actual.sexo}`;
  });

  ngOnInit(): void {
    this.folioPaciente = this.ruta.snapshot.paramMap.get('folioPaciente') ?? '';
    this.pacientes.obtener(this.folioPaciente).subscribe({
      next: (paciente) => this.paciente.set(paciente),
      error: (error: unknown) =>
        this.error.set(error instanceof HttpErrorResponse && error.status === 404 ? 'Paciente no encontrado' : mensajeDeError(error)),
    });
  }

  protected abrirTest(tipo: TipoTest): void {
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
      .abrir(tipo, this.folioPaciente)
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
