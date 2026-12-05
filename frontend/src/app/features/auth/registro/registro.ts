import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { mensajeDeError } from '../../../core/errores/mensaje-error';
import { Alerta } from '../../../shared/alerta/alerta';
import { Insignia } from '../../../shared/insignia/insignia';
import { Marca } from '../../../shared/marca/marca';
import { PantallaAcceso } from '../pantalla-acceso/pantalla-acceso';
import { RegistroService, SolicitudRegistro } from '../registro.service';

@Component({
  selector: 'app-registro',
  imports: [ReactiveFormsModule, RouterLink, Alerta, Insignia, Marca, PantallaAcceso],
  templateUrl: './registro.html',
  styleUrls: ['../contenido-tarjeta.css', './registro.css'],
})
export class Registro {
  private readonly servicio = inject(RegistroService);

  protected readonly formulario = inject(NonNullableFormBuilder).group({
    nombre: ['', [Validators.required, Validators.maxLength(100)]],
    apellidos: ['', [Validators.required, Validators.maxLength(100)]],
    fechaNacimiento: ['', Validators.required],
    sexo: ['', Validators.required],
    cedulaProfesional: ['', [Validators.required, Validators.minLength(7), Validators.maxLength(9)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(255)]],
    contrasena: ['', [Validators.required, Validators.minLength(12), Validators.maxLength(128)]],
  });
  protected readonly enviando = signal(false);
  protected readonly enviada = signal(false);
  protected readonly error = signal<string | null>(null);

  protected enviar(): void {
    if (this.enviando()) {
      return;
    }
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      this.error.set('Revisa los datos: hay campos vacíos o con un formato incorrecto');
      return;
    }
    this.enviando.set(true);
    this.error.set(null);
    this.servicio
      .solicitar(this.formulario.getRawValue() as SolicitudRegistro)
      .pipe(finalize(() => this.enviando.set(false)))
      .subscribe({
        next: () => this.enviada.set(true),
        error: (error) => this.error.set(mensajeDeError(error)),
      });
  }
}
