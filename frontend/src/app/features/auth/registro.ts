import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { mensajeDeError } from '../../core/errores/mensaje-error';
import { Icono } from '../../shared/icono';
import { Marca } from '../../shared/marca';
import { Pulso } from '../../shared/pulso';
import { RegistroService, SolicitudRegistro } from './registro.service';

@Component({
  selector: 'app-registro',
  imports: [ReactiveFormsModule, RouterLink, Icono, Marca, Pulso],
  template: `
    <div class="pantalla-azul">
      <app-pulso />
      <section class="tarjeta-acceso tarjeta-ancha">
        @if (enviada()) {
          <div class="confirmacion">
            <span class="vacio-icono"><app-icono nombre="exito" [tamano]="28" /></span>
            <h1>Solicitud enviada</h1>
            <p role="status" class="subtitulo">
              Tu solicitud quedó registrada y está pendiente de revisión por un administrador. Podrás iniciar sesión cuando la
              apruebe.
            </p>
            <a class="boton boton-primario" routerLink="/acceso">Volver al inicio de sesión</a>
          </div>
        } @else {
          <app-marca [tamano]="44" />
          <h1>Solicita tu acceso</h1>
          <p class="subtitulo">Un administrador revisará tus datos antes de activar tu cuenta.</p>
          <form class="formulario formulario-doble" [formGroup]="formulario" (ngSubmit)="enviar()">
            <label class="campo">
              Nombre
              <input formControlName="nombre" autocomplete="given-name" />
            </label>
            <label class="campo">
              Apellidos
              <input formControlName="apellidos" autocomplete="family-name" />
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
            <label class="campo completo">
              Cédula profesional
              <input formControlName="cedulaProfesional" />
              <span class="ayuda">Entre 7 y 9 caracteres.</span>
            </label>
            <label class="campo completo">
              Correo
              <input type="email" formControlName="email" autocomplete="email" />
            </label>
            <label class="campo completo">
              Contraseña
              <input type="password" formControlName="contrasena" autocomplete="new-password" />
              <span class="ayuda">Mínimo 12 caracteres.</span>
            </label>
            @if (error(); as mensaje) {
              <p role="alert" class="alerta alerta-error completo"><app-icono nombre="alerta" />{{ mensaje }}</p>
            }
            <button type="submit" class="boton boton-primario completo" [disabled]="enviando()">Enviar solicitud</button>
          </form>
          <p class="pie">¿Ya tienes cuenta? <a routerLink="/acceso">Inicia sesión</a></p>
        }
      </section>
    </div>
  `,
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
