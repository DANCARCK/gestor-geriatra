import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icono } from './icono';

@Component({
  selector: 'app-encabezado',
  imports: [RouterLink, Icono],
  host: { style: 'display: block' },
  styles: `
    .banda {
      --foco: #fff;
      color: #fff;
      background: var(--azul);
      padding: 1.75rem var(--margen-pagina) 2rem;
    }

    .interior {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      justify-content: space-between;
      gap: 1rem 1.5rem;
      max-width: var(--ancho-contenido);
      margin: 0 auto;
    }

    .volver {
      display: inline-flex;
      align-items: center;
      gap: 0.125rem;
      margin: 0 0 0.5rem -0.25rem;
      font-size: 0.9375rem;
      font-weight: 500;
      color: rgba(255, 255, 255, 0.88);
    }

    .volver:hover {
      color: #fff;
    }

    h1 {
      overflow-wrap: anywhere;
    }

    .subtitulo {
      margin-top: 0.375rem;
      color: rgba(255, 255, 255, 0.86);
    }

    .acciones {
      display: flex;
      gap: 0.75rem;
    }

    .acciones:empty {
      display: none;
    }
  `,
  template: `
    <header class="banda">
      <div class="interior">
        <div>
          @if (volverA(); as destino) {
            <a class="volver" [routerLink]="destino"><app-icono nombre="volver" [tamano]="18" />{{ etiquetaVolver() }}</a>
          }
          <h1>{{ titulo() }}</h1>
          @if (subtitulo(); as texto) {
            <p class="subtitulo">{{ texto }}</p>
          }
        </div>
        <div class="acciones"><ng-content /></div>
      </div>
    </header>
  `,
})
export class Encabezado {
  readonly titulo = input.required<string>();
  readonly subtitulo = input('');
  readonly volverA = input('');
  readonly etiquetaVolver = input('Volver');
}
