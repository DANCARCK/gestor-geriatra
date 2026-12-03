import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { mensajeDeError } from '../../core/errores/mensaje-error';
import { Encabezado } from '../../shared/encabezado';
import { Icono } from '../../shared/icono';
import { iniciales } from '../../shared/iniciales';
import { Paciente, PacientesService } from './pacientes.service';

@Component({
  selector: 'app-lista-pacientes',
  imports: [RouterLink, Encabezado, Icono],
  template: `
    <app-encabezado titulo="Pacientes" [subtitulo]="resumen()">
      <a class="boton boton-inverso" routerLink="/pacientes/nuevo"><app-icono nombre="mas" [tamano]="18" />Nuevo paciente</a>
    </app-encabezado>
    <section class="pagina">
      @if (error(); as mensaje) {
        <p role="alert" class="alerta alerta-error"><app-icono nombre="alerta" />{{ mensaje }}</p>
      }
      @if (cargado() && pacientes().length === 0) {
        <div class="vacio">
          <span class="vacio-icono"><app-icono nombre="pacientes" [tamano]="26" /></span>
          <h2>Aún no tienes pacientes</h2>
          <p>Usa Nuevo paciente para registrar al primero y comenzar sus evaluaciones.</p>
        </div>
      }
      @if (pacientes().length > 0) {
        <ul class="grupo">
          @for (paciente of pacientes(); track paciente.folioPaciente) {
            <li>
              <a class="fila fila-enlace" [routerLink]="['/pacientes', paciente.folioPaciente]">
                <span class="avatar">{{ siglas(paciente) }}</span>
                <span class="fila-texto">
                  <strong>{{ paciente.nombre }} {{ paciente.apellidos }}</strong>
                  <span class="meta">{{ paciente.edad }} años, {{ paciente.sexo }}</span>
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

  protected siglas(paciente: Paciente): string {
    return iniciales(paciente.nombre, paciente.apellidos);
  }
}
