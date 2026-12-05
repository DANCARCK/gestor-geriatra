import { Component, input } from '@angular/core';
import { Pulso } from '../../../shared/pulso/pulso';

@Component({
  selector: 'app-pantalla-acceso',
  imports: [Pulso],
  templateUrl: './pantalla-acceso.html',
  styleUrl: './pantalla-acceso.css',
})
export class PantallaAcceso {
  readonly ancha = input(false);
}
