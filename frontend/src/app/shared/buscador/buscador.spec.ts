import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Buscador } from './buscador';

@Component({
  imports: [Buscador],
  template: '<app-buscador [(valor)]="texto" placeholder="Buscar paciente" etiqueta="Buscar paciente por nombre" />',
})
class Anfitrion {
  readonly texto = signal('');
}

describe('Buscador', () => {
  it('propaga lo que se escribe al valor enlazado y usa la etiqueta accesible', async () => {
    const fixture = TestBed.createComponent(Anfitrion);
    await fixture.whenStable();
    const campo = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>('input[type="search"]')!;
    expect(campo.placeholder).toBe('Buscar paciente');
    expect(campo.getAttribute('aria-label')).toBe('Buscar paciente por nombre');
    campo.value = 'marta';
    campo.dispatchEvent(new Event('input'));
    expect(fixture.componentInstance.texto()).toBe('marta');
  });
});
