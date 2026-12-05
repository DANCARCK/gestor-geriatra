import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icono, NombreIcono } from '../icono/icono';
import { Insignia } from '../insignia/insignia';

@Component({
  selector: 'app-encabezado',
  imports: [RouterLink, Icono, Insignia],
  templateUrl: './encabezado.html',
  styleUrl: './encabezado.css',
})
export class Encabezado {
  readonly titulo = input.required<string>();
  readonly subtitulo = input('');
  readonly icono = input<NombreIcono | ''>('');
  readonly volverA = input('');
  readonly etiquetaVolver = input('Volver');
}
