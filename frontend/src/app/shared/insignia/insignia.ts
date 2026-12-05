import { Component, input } from '@angular/core';
import { Icono, NombreIcono } from '../icono/icono';

@Component({
  selector: 'app-insignia',
  imports: [Icono],
  host: { '[style.width.px]': 'tamano()', '[style.height.px]': 'tamano()' },
  templateUrl: './insignia.html',
  styleUrl: './insignia.css',
})
export class Insignia {
  readonly icono = input.required<NombreIcono>();
  readonly tamano = input(60);
  readonly tamanoIcono = input(26);
}
