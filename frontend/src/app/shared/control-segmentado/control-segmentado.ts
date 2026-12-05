import { Component, input, model } from '@angular/core';

export interface OpcionSegmentada<T extends string> {
  valor: T;
  titulo: string;
}

@Component({
  selector: 'app-control-segmentado',
  templateUrl: './control-segmentado.html',
  styleUrl: './control-segmentado.css',
})
export class ControlSegmentado<T extends string> {
  readonly opciones = input.required<readonly OpcionSegmentada<T>[]>();
  readonly valor = model.required<T>();
  readonly etiqueta = input('');
}
