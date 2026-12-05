import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { mensajeDeError } from '../../../core/errores/mensaje-error';
import { inicioPorRol } from '../../../core/sesion/guards';
import { SesionService } from '../../../core/sesion/sesion.service';
import { Alerta } from '../../../shared/alerta/alerta';
import { Marca } from '../../../shared/marca/marca';
import { PantallaAcceso } from '../pantalla-acceso/pantalla-acceso';

@Component({
  selector: 'app-acceso',
  imports: [ReactiveFormsModule, RouterLink, Alerta, Marca, PantallaAcceso],
  templateUrl: './acceso.html',
  styleUrls: ['../contenido-tarjeta.css'],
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
