import { Component, inject, signal } from '@angular/core';
import { AbstractControl, NonNullableFormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { mensajeDeError } from '../../../core/errores/mensaje-error';
import { Alerta } from '../../../shared/alerta/alerta';
import { Encabezado } from '../../../shared/encabezado/encabezado';
import { DatosPacienteNuevo, PacientesService } from '../pacientes.service';

function fechaNoFutura(control: AbstractControl<string>): ValidationErrors | null {
  const hoy = new Date().toLocaleDateString('en-CA');
  return control.value > hoy ? { futura: true } : null;
}

@Component({
  selector: 'app-nuevo-paciente',
  imports: [ReactiveFormsModule, RouterLink, Alerta, Encabezado],
  templateUrl: './nuevo-paciente.html',
})
export class NuevoPaciente {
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
      .crear(this.formulario.getRawValue() as DatosPacienteNuevo)
      .pipe(finalize(() => this.enviando.set(false)))
      .subscribe({
        next: (paciente) => void this.router.navigate(['/pacientes', paciente.folioPaciente]),
        error: (error: unknown) => this.error.set(mensajeDeError(error)),
      });
  }
}
