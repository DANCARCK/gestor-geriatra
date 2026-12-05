import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icono, NombreIcono } from './icono';

@Component({
  selector: 'app-encabezado',
  imports: [RouterLink, Icono],
  host: { style: 'display: block' },
  styles: `
    .encabezado {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      justify-content: space-between;
      gap: 1rem 1.5rem;
      padding-bottom: 1.5rem;
      border-bottom: 1px solid var(--borde);
    }

    .volver {
      display: inline-flex;
      align-items: center;
      gap: 0.125rem;
      margin: 0 0 0.625rem -0.25rem;
      font-size: 0.875rem;
      font-weight: 500;
      color: var(--texto-3);
    }

    .volver:hover {
      color: var(--azul);
    }

    .titular {
      display: flex;
      align-items: center;
      gap: 0.875rem;
    }

    .titular-icono {
      display: inline-grid;
      flex: none;
      place-items: center;
      width: 2.75rem;
      height: 2.75rem;
      border-radius: 50%;
      background: var(--azul-suave);
      color: var(--azul);
    }

    .linea-titulo {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 0.25rem 1.5rem;
    }

    h1 {
      overflow-wrap: anywhere;
    }

    .subtitulo {
      margin-top: 0.375rem;
      color: var(--texto-2);
    }

    .acciones {
      display: flex;
      flex-wrap: wrap;
      gap: 0.75rem;
    }

    .acciones:empty {
      display: none;
    }
  `,
  template: `
    <header class="encabezado">
      <div>
        @if (volverA(); as destino) {
          <a class="volver" [routerLink]="destino"><app-icono nombre="volver" [tamano]="18" />{{ etiquetaVolver() }}</a>
        }
        <div class="titular">
          @if (icono(); as nombre) {
            <span class="titular-icono"><app-icono [nombre]="nombre" [tamano]="22" /></span>
          }
          <div>
            <div class="linea-titulo">
              <h1>{{ titulo() }}</h1>
              <ng-content select="[junto-titulo]" />
            </div>
            @if (subtitulo(); as texto) {
              <p class="subtitulo">{{ texto }}</p>
            }
            <ng-content select="[bajo-titulo]" />
          </div>
        </div>
      </div>
      <div class="acciones"><ng-content /></div>
    </header>
  `,
})
export class Encabezado {
  readonly titulo = input.required<string>();
  readonly subtitulo = input('');
  readonly icono = input<NombreIcono | ''>('');
  readonly volverA = input('');
  readonly etiquetaVolver = input('Volver');
}
