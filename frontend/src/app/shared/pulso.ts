import { Component } from '@angular/core';

@Component({
  selector: 'app-pulso',
  host: { style: 'display: contents' },
  template: `
    <svg class="pulso" viewBox="0 0 1600 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <polyline
        points="0,130 300,130 330,130 350,112 372,130 400,130 418,152 440,36 470,214 492,130 520,130 556,102 590,130 1000,130 1030,130 1050,112 1072,130 1100,130 1118,152 1140,36 1170,214 1192,130 1220,130 1256,102 1290,130 1600,130"
      />
    </svg>
  `,
})
export class Pulso {}
