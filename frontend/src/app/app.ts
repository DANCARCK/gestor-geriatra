import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { SesionService } from './core/sesion/sesion.service';
import { Icono } from './shared/icono';
import { iniciales } from './shared/iniciales';
import { Marca } from './shared/marca';

@Component({
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icono, Marca],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  private readonly sesion = inject(SesionService);
  private readonly router = inject(Router);

  protected readonly usuario = this.sesion.usuario;
  protected readonly colapsado = signal(false);
  protected readonly nombre = computed(() => {
    const actual = this.usuario();
    return actual === null ? '' : [actual.nombre, actual.apellidos].filter(Boolean).join(' ');
  });
  protected readonly siglas = computed(() => {
    const actual = this.usuario();
    return actual === null ? '' : iniciales(actual.nombre, actual.apellidos) || iniciales(actual.email);
  });
  protected readonly rol = computed(() => (this.usuario()?.rol === 'administrador' ? 'Administrador' : 'Geriatra'));

  protected alternarMenu(): void {
    this.colapsado.update((valor) => !valor);
  }

  protected cerrarSesion(): void {
    this.sesion.cerrar().subscribe({
      next: () => void this.router.navigate(['/acceso']),
      error: (error) => console.error('No se pudo cerrar la sesión', error.status),
    });
  }
}
