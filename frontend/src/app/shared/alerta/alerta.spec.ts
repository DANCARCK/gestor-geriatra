import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Alerta } from './alerta';

@Component({ imports: [Alerta], template: '<app-alerta>Algo salió mal</app-alerta>' })
class Anfitrion {}

describe('Alerta', () => {
  it('muestra el mensaje proyectado con rol de alerta', async () => {
    const fixture = TestBed.createComponent(Anfitrion);
    await fixture.whenStable();
    const alerta = (fixture.nativeElement as HTMLElement).querySelector('[role="alert"]')!;
    expect(alerta.textContent).toContain('Algo salió mal');
  });
});
