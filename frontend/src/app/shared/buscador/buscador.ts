import { Component, input, model } from '@angular/core';
import { Icono } from '../icono/icono';

@Component({
  selector: 'app-buscador',
  imports: [Icono],
  templateUrl: './buscador.html',
  styleUrl: './buscador.css',
})
export class Buscador {
  readonly valor = model('');
  readonly placeholder = input('Buscar');
  readonly etiqueta = input('Buscar');

  protected escribir(evento: Event): void {
    this.valor.set((evento.target as HTMLInputElement).value);
  }
}
