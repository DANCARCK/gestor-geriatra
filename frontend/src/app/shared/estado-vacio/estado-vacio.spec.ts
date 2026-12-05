import { TestBed } from '@angular/core/testing';
import { EstadoVacio } from './estado-vacio';

describe('EstadoVacio', () => {
  it('muestra el título y el texto indicados', async () => {
    const fixture = TestBed.createComponent(EstadoVacio);
    fixture.componentRef.setInput('icono', 'buscar');
    fixture.componentRef.setInput('titulo', 'Sin resultados');
    fixture.componentRef.setInput('texto', 'Prueba con otra búsqueda.');
    await fixture.whenStable();
    const html = fixture.nativeElement as HTMLElement;
    expect(html.querySelector('h2')!.textContent).toBe('Sin resultados');
    expect(html.querySelector('p')!.textContent).toBe('Prueba con otra búsqueda.');
  });
});
