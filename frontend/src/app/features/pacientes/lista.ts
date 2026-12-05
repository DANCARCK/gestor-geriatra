import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { mensajeDeError } from '../../core/errores/mensaje-error';
import { coincide } from '../../shared/busqueda';
import { Encabezado } from '../../shared/encabezado';
import { Icono } from '../../shared/icono';
import { iniciales } from '../../shared/iniciales';
import { Paciente, PacientesService } from './pacientes.service';

@Component({
  selector: 'app-lista-pacientes',
  imports: [RouterLink, Encabezado, Icono],
  template: `
    <section class="pagina">
      <app-encabezado titulo="Pacientes" icono="pacientes" [subtitulo]="resumen()">
        <a class="boton boton-primario" routerLink="/pacientes/nuevo"><app-icono nombre="mas" [tamano]="18" />Nuevo paciente</a>
        <label class="buscador">
          <app-icono nombre="buscar" [tamano]="18" />
          <input type="search" placeholder="Buscar por nombre o folio" aria-label="Buscar paciente por nombre o folio" autocomplete="off" [value]="busqueda()" (input)="buscar($event)" />
        </label>
      </app-encabezado>
      @if (error(); as mensaje) {
        <p role="alert" class="alerta alerta-error"><app-icono nombre="alerta" />{{ mensaje }}</p>
      }
      @if (cargado() && pacientes().length === 0) {
        <div class="vacio">
          <span class="vacio-icono"><app-icono nombre="pacientes" [tamano]="26" /></span>
          <h2>Aún no tienes pacientes</h2>
          <p>Usa Nuevo paciente para registrar al primero y comenzar sus evaluaciones.</p>
        </div>
      } @else if (cargado() && visibles().length === 0) {
        <div class="vacio">
          <span class="vacio-icono"><app-icono nombre="buscar" [tamano]="26" /></span>
          <h2>Sin resultados</h2>
          <p>Ningún paciente coincide con «{{ busqueda().trim() }}». Prueba con otro nombre o folio.</p>
        </div>
      }
      @if (visibles().length > 0) {
        <ul class="grupo">
          @for (paciente of visibles(); track paciente.folioPaciente) {
            <li>
              <a class="fila fila-enlace" [routerLink]="['/pacientes', paciente.folioPaciente]">
                <span class="avatar">{{ siglas(paciente) }}</span>
                <span class="fila-texto">
                  <strong>{{ paciente.nombre }} {{ paciente.apellidos }}</strong>
                  <span class="meta">Folio: <strong>{{ paciente.folioPaciente }}</strong>, {{ paciente.edad }} años, {{ paciente.sexo }}</span>
                </span>
                <app-icono class="fila-icono" nombre="chevron" />
              </a>
            </li>
          }
        </ul>
      }
    </section>
  `,
})
export class Lista implements OnInit {
  private readonly servicio = inject(PacientesService);

  protected readonly pacientes = signal<Paciente[]>([]);
  protected readonly cargado = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly busqueda = signal('');
  protected readonly visibles = computed(() =>
    this.pacientes().filter((paciente) => coincide(this.busqueda(), paciente.nombre, paciente.apellidos, paciente.folioPaciente)),
  );
  protected readonly resumen = computed(() => {
    const total = this.pacientes().length;
    if (!this.cargado()) {
      return '';
    }
    return total === 1 ? '1 paciente registrado' : `${total} pacientes registrados`;
  });

  ngOnInit(): void {
    this.servicio.listar().subscribe({
      next: (pacientes) => {
        this.pacientes.set(pacientes);
        this.cargado.set(true);
      },
      error: (error: unknown) => this.error.set(mensajeDeError(error)),
    });
  }

  protected buscar(evento: Event): void {
    this.busqueda.set((evento.target as HTMLInputElement).value);
  }

  protected siglas(paciente: Paciente): string {
    return iniciales(paciente.nombre, paciente.apellidos);
  }
}
