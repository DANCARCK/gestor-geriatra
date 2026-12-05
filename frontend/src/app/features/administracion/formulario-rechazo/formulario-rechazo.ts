import { Component, input, output, signal } from '@angular/core';

@Component({
  selector: 'app-formulario-rechazo',
  templateUrl: './formulario-rechazo.html',
  styleUrl: './formulario-rechazo.css',
})
export class FormularioRechazo {
  readonly ocupado = input(false);
  readonly confirmar = output<string>();
  readonly cancelar = output<void>();

  protected readonly motivo = signal('');

  protected escribir(evento: Event): void {
    this.motivo.set((evento.target as HTMLInputElement).value);
  }
}
