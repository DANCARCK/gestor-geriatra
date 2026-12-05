import { TestBed } from '@angular/core/testing';
import { EVALUACIONES } from '../evaluaciones';
import { FilaEvaluacion } from './fila-evaluacion';

describe('FilaEvaluacion', () => {
  function crear(deshabilitada = false) {
    const fixture = TestBed.createComponent(FilaEvaluacion);
    fixture.componentRef.setInput('evaluacion', EVALUACIONES[0]);
    fixture.componentRef.setInput('deshabilitada', deshabilitada);
    return fixture;
  }

  it('emite la vista elegida al pulsar Test o Histórico', async () => {
    const fixture = crear();
    const vistas: string[] = [];
    fixture.componentInstance.abrir.subscribe((vista) => vistas.push(vista));
    await fixture.whenStable();
    const botones = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('button'));
    botones[0].click();
    botones[1].click();
    expect(vistas).toEqual(['formulario', 'historial']);
  });

  it('deshabilita los botones mientras se abre otro test', async () => {
    const fixture = crear(true);
    await fixture.whenStable();
    const botones = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('button'));
    expect(botones.every((boton) => boton.disabled)).toBe(true);
  });
});
