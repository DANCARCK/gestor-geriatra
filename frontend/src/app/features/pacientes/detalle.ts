import { formatDate } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, LOCALE_ID, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { finalize } from 'rxjs';
import { mensajeDeError } from '../../core/errores/mensaje-error';
import { coincide } from '../../shared/busqueda';
import { Encabezado } from '../../shared/encabezado';
import { Icono } from '../../shared/icono';
import { Paciente, PacientesService } from './pacientes.service';
import { TestsService, TipoTest, VistaTest } from './tests.service';

const TESTS: { tipo: TipoTest; nombre: string; descripcion: string }[] = [
  { tipo: 'katz', nombre: 'Katz', descripcion: 'Actividades básicas de la vida diaria' },
  { tipo: 'lawton', nombre: 'Lawton', descripcion: 'Actividades instrumentales de la vida diaria' },
  { tipo: 'sppb', nombre: 'SPPB', descripcion: 'Equilibrio, marcha y fuerza de piernas' },
  { tipo: 'minicog', nombre: 'MiniCog', descripcion: 'Tamizaje breve de deterioro cognitivo' },
  { tipo: 'mmse', nombre: 'MMSE', descripcion: 'Evaluación cognitiva Mini-Mental' },
];

@Component({
  selector: 'app-detalle-paciente',
  imports: [Encabezado, Icono],
  styles: `
    .evaluaciones {
      display: grid;
      gap: 0.25rem;
    }

    .dato-folio {
      color: var(--texto-2);
    }

    .datos-paciente {
      display: flex;
      flex-wrap: wrap;
      gap: 0.25rem 1.5rem;
      margin-top: 0.375rem;
      color: var(--texto-2);
    }

    .dato-folio strong,
    .datos-paciente strong {
      font-weight: 600;
      color: var(--texto);
    }

    .test-nombre {
      font-family: var(--fuente-titulo);
      font-weight: 600;
      color: var(--marino);
    }

    .test-descripcion {
      font-size: 0.875rem;
      color: var(--texto-2);
    }

    .fila-test .boton {
      min-width: 6.5rem;
    }

    .fila-test .boton-secundario {
      color: var(--azul);
      border-color: var(--azul);
    }

    .fila-test .boton-secundario:hover:not(:disabled) {
      color: var(--azul-hover);
    }

    @media (max-width: 40rem) {
      .fila-test {
        flex-wrap: wrap;
      }

      .fila-test .acciones-fila {
        width: 100%;
      }

      .fila-test .boton {
        flex: 1;
      }
    }
  `,
  template: `
    <section class="pagina">
      <app-encabezado
        [titulo]="titulo()"
        icono="usuario"
        volverA="/pacientes"
        etiquetaVolver="Volver al listado de pacientes"
      >
        @if (paciente(); as actual) {
          <span junto-titulo class="dato-folio">Folio: <strong>{{ actual.folioPaciente }}</strong></span>
        }
        @if (paciente(); as actual) {
          <p bajo-titulo class="datos-paciente">
            <span>Fecha de nacimiento: <strong>{{ nacimiento() }}</strong></span>
            <span>Edad: <strong>{{ actual.edad }} años</strong></span>
            <span>Género: <strong>{{ actual.sexo }}</strong></span>
          </p>
        }
      </app-encabezado>
      @if (error(); as mensaje) {
        <p role="alert" class="alerta alerta-error"><app-icono nombre="alerta" />{{ mensaje }}</p>
      }
      @if (paciente()) {
        <div class="barra-seccion">
          <div class="evaluaciones">
            <h2>Evaluaciones geriátricas</h2>
            <p class="meta">Test registra una evaluación nueva; Histórico muestra las anteriores.</p>
          </div>
          <label class="buscador">
            <app-icono nombre="buscar" [tamano]="18" />
            <input type="search" placeholder="Buscar evaluación" aria-label="Buscar evaluación" autocomplete="off" [value]="busqueda()" (input)="buscar($event)" />
          </label>
        </div>

        @if (visibles().length === 0) {
          <div class="vacio">
            <span class="vacio-icono"><app-icono nombre="buscar" [tamano]="26" /></span>
            <h2>Sin resultados</h2>
            <p>Ninguna evaluación coincide con «{{ busqueda().trim() }}».</p>
          </div>
        } @else {
          <ul class="grupo">
            @for (test of visibles(); track test.tipo) {
              <li class="fila fila-test">
                <span class="fila-texto">
                  <span class="test-nombre">{{ test.nombre }}</span>
                  <span class="test-descripcion">{{ test.descripcion }}</span>
                </span>
                <span class="acciones-fila">
                  <button
                    type="button"
                    class="boton boton-primario boton-chico"
                    [attr.aria-label]="'Registrar test ' + test.nombre"
                    [disabled]="abriendo()"
                    (click)="abrirTest(test.tipo, 'formulario')"
                  >
                    <app-icono nombre="archivo" [tamano]="16" />
                    Test
                  </button>
                  <button
                    type="button"
                    class="boton boton-secundario boton-chico"
                    [attr.aria-label]="'Ver histórico de ' + test.nombre"
                    [disabled]="abriendo()"
                    (click)="abrirTest(test.tipo, 'historial')"
                  >
                    <app-icono nombre="grafica" [tamano]="16" />
                    Histórico
                  </button>
                </span>
              </li>
            }
          </ul>
        }
      }
    </section>
  `,
})
export class Detalle implements OnInit {
  private readonly ruta = inject(ActivatedRoute);
  private readonly pacientes = inject(PacientesService);
  private readonly serviciosTests = inject(TestsService);
  private readonly idioma = inject(LOCALE_ID);
  private folioPaciente = '';

  protected readonly paciente = signal<Paciente | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly abriendo = signal(false);
  protected readonly busqueda = signal('');
  protected readonly visibles = computed(() =>
    TESTS.filter((test) => coincide(this.busqueda(), test.nombre, test.descripcion)),
  );
  protected readonly titulo = computed(() => {
    const actual = this.paciente();
    return actual === null ? 'Paciente' : `${actual.nombre} ${actual.apellidos}`;
  });
  protected readonly nacimiento = computed(() => {
    const actual = this.paciente();
    return actual === null ? '' : formatDate(actual.fechaNacimiento, "d 'de' MMMM 'de' y", this.idioma);
  });

  ngOnInit(): void {
    this.folioPaciente = this.ruta.snapshot.paramMap.get('folioPaciente') ?? '';
    this.pacientes.obtener(this.folioPaciente).subscribe({
      next: (paciente) => this.paciente.set(paciente),
      error: (error: unknown) =>
        this.error.set(error instanceof HttpErrorResponse && error.status === 404 ? 'Paciente no encontrado' : mensajeDeError(error)),
    });
  }

  protected buscar(evento: Event): void {
    this.busqueda.set((evento.target as HTMLInputElement).value);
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
