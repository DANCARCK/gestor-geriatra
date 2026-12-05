import { Component, inject, signal } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { SesionService } from './core/sesion/sesion.service';
import { BarraLateral } from './layout/barra-lateral/barra-lateral';

@Component({
  imports: [RouterOutlet, BarraLateral],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  private readonly sesion = inject(SesionService);
  private readonly router = inject(Router);

  protected readonly usuario = this.sesion.usuario;
  protected readonly colapsado = signal(false);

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
