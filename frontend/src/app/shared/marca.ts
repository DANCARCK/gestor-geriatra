import { Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-marca',
  host: { style: 'display: inline-flex' },
  template: `
    <svg viewBox="0 0 40 40" [attr.width]="tamano()" [attr.height]="tamano()" role="img" aria-label="Gestor geriátrico">
      <rect width="40" height="40" rx="10" [attr.fill]="fondo()" />
      <polyline
        points="6,21 13,21 17,12 23,29 27,21 34,21"
        fill="none"
        [attr.stroke]="trazo()"
        stroke-width="3"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
  `,
})
export class Marca {
  readonly tamano = input(40);
  readonly sobreAzul = input(false);

  protected readonly fondo = computed(() => (this.sobreAzul() ? '#ffffff' : '#0a365c'));
  protected readonly trazo = computed(() => (this.sobreAzul() ? '#0a365c' : '#ffffff'));
}
