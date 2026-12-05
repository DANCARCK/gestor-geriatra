import { Component, input } from '@angular/core';
import { NombreIcono } from '../icono/icono';
import { Insignia } from '../insignia/insignia';

@Component({
  selector: 'app-estado-vacio',
  imports: [Insignia],
  templateUrl: './estado-vacio.html',
  styleUrl: './estado-vacio.css',
})
export class EstadoVacio {
  readonly icono = input.required<NombreIcono>();
  readonly titulo = input.required<string>();
  readonly texto = input.required<string>();
}
