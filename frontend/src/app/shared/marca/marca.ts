import { Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-marca',
  host: { style: 'display: inline-flex' },
  templateUrl: './marca.html',
})
export class Marca {
  readonly tamano = input(40);
  readonly sobreAzul = input(false);

  protected readonly fondo = computed(() => (this.sobreAzul() ? '#ffffff' : '#0a365c'));
  protected readonly trazo = computed(() => (this.sobreAzul() ? '#0a365c' : '#ffffff'));
}
