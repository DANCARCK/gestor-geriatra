import { Component, inject, signal } from '@angular/core';
import { AbstractControl, NonNullableFormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { mensajeDeError } from '../../core/errores/mensaje-error';
import { Encabezado } from '../../shared/encabezado';
import { Icono } from '../../shared/icono';
import { NuevoPaciente, PacientesService } from './pacientes.service';

function fechaNoFutura(control: AbstractControl<string>): ValidationErrors | null {
  const hoy = new Date().toLocaleDateString('en-CA');
  return control.value > hoy ? { futura: true } : null;
}

@Component({
  selector: 'app-nuevo-paciente',
  imports: [ReactiveFormsModule, RouterLink, Encabezado, Icono],
  template: `
    <section class="pagina pagina-estrecha">
      <app-encabezado
        titulo="Nuevo paciente"
        subtitulo="Registra sus datos básicos. Después podrás aplicarle las evaluaciones."
        volverA="/pacientes"
        etiquetaVolver="Pacientes"
      />
      <form class="tarjeta-formulario formulario formulario-doble" [formGroup]="formulario" (ngSubmit)="enviar()">
        <label class="campo">
          Nombre
          <input formControlName="nombre" maxlength="100" autocomplete="off" />
        </label>
        <label class="campo">
          Apellidos
          <input formControlName="apellidos" maxlength="100" autocomplete="off" />
        </label>
        <label class="campo">
          Fecha de nacimiento
          <input type="date" formControlName="fechaNacimiento" />
        </label>
        <label class="campo">
          Sexo
          <select formControlName="sexo">
            <option value="">Selecciona</option>
            <option value="femenino">Femenino</option>
            <option value="masculino">Masculino</option>
          </select>
        </label>
        @if (error(); as mensaje) {
          <p role="alert" class="alerta alerta-error completo"><app-icono nombre="alerta" />{{ mensaje }}</p>
        }
        <div class="acciones-formulario completo">
          <button type="submit" class="boton boton-primario" [disabled]="enviando()">Guardar paciente</button>
          <a class="boton boton-texto" routerLink="/pacientes">Cancelar</a>
        </div>
      </form>
    </section>
  `,
})
export class Nuevo {
  private readonly servicio = inject(PacientesService);
  private readonly router = inject(Router);

  protected readonly formulario = inject(NonNullableFormBuilder).group({
    nombre: ['', [Validators.required, Validators.maxLength(100)]],
    apellidos: ['', [Validators.required, Validators.maxLength(100)]],
    fechaNacimiento: ['', [Validators.required, fechaNoFutura]],
    sexo: ['', Validators.required],
  });
  protected readonly enviando = signal(false);
  protected readonly error = signal<string | null>(null);

  protected enviar(): void {
    if (this.enviando()) {
      return;
    }
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      this.error.set('Revisa los datos: hay campos vacíos o la fecha de nacimiento es futura');
      return;
    }
    this.enviando.set(true);
    this.error.set(null);
    this.servicio
      .crear(this.formulario.getRawValue() as NuevoPaciente)
      .pipe(finalize(() => this.enviando.set(false)))
      .subscribe({
        next: (paciente) => void this.router.navigate(['/pacientes', paciente.folioPaciente]),
        error: (error: unknown) => this.error.set(mensajeDeError(error)),
      });
  }
}
