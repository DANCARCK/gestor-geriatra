import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { mensajeDeError } from '../../core/errores/mensaje-error';
import { inicioPorRol } from '../../core/sesion/guards';
import { SesionService } from '../../core/sesion/sesion.service';
import { Icono } from '../../shared/icono';
import { Marca } from '../../shared/marca';
import { Pulso } from '../../shared/pulso';

@Component({
  selector: 'app-acceso',
  imports: [ReactiveFormsModule, RouterLink, Icono, Marca, Pulso],
  template: `
    <div class="pantalla-azul">
      <app-pulso />
      <section class="tarjeta-acceso">
        <app-marca [tamano]="44" />
        <h1>Inicia sesión</h1>
        <p class="subtitulo">Accede a tus pacientes y a sus evaluaciones geriátricas.</p>
        <form class="formulario" [formGroup]="formulario" (ngSubmit)="enviar()">
          <label class="campo">
            Correo
            <input type="email" formControlName="email" autocomplete="username" />
          </label>
          <label class="campo">
            Contraseña
            <input type="password" formControlName="contrasena" autocomplete="current-password" />
          </label>
          @if (error(); as mensaje) {
            <p role="alert" class="alerta alerta-error"><app-icono nombre="alerta" />{{ mensaje }}</p>
          }
          <button type="submit" class="boton boton-primario boton-completo" [disabled]="enviando()">Iniciar sesión</button>
        </form>
        <p class="pie">¿Eres geriatra y aún no tienes cuenta? <a routerLink="/registro">Solicita acceso</a></p>
      </section>
    </div>
  `,
})
export class Acceso {
  private readonly sesion = inject(SesionService);
  private readonly router = inject(Router);

  protected readonly formulario = inject(NonNullableFormBuilder).group({
    email: ['', Validators.required],
    contrasena: ['', Validators.required],
  });
  protected readonly enviando = signal(false);
  protected readonly error = signal<string | null>(null);

  protected enviar(): void {
    if (this.formulario.invalid || this.enviando()) {
      return;
    }
    this.enviando.set(true);
    this.error.set(null);
    this.sesion
      .iniciar(this.formulario.getRawValue())
      .pipe(finalize(() => this.enviando.set(false)))
      .subscribe({
        next: (usuario) => void this.router.navigateByUrl(inicioPorRol(usuario.rol)),
        error: (error) => this.error.set(mensajeDeError(error)),
      });
  }
}
