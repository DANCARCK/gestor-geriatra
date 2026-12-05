import { Component, input } from '@angular/core';

@Component({
  selector: 'app-avatar',
  host: {
    '[style.width.px]': 'tamano()',
    '[style.height.px]': 'tamano()',
    '[class.invertido]': 'invertido()',
  },
  templateUrl: './avatar.html',
  styleUrl: './avatar.css',
})
export class Avatar {
  readonly siglas = input.required<string>();
  readonly tamano = input(42);
  readonly invertido = input(false);
}
