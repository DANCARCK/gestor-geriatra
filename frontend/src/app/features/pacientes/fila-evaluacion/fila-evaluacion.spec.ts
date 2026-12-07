import { TestBed } from '@angular/core/testing';
import { ResumenTest } from '../tests.service';
import { FilaEvaluacion } from './fila-evaluacion';

const BASE: ResumenTest = {
  tipoTest: 'katz',
  nombre: 'Índice de Katz',
  estado: 'con_registros',
  tieneRegistros: true,
  ultimo: { idTest: 2, fechaCreacion: '2026-12-06', resultado: 6, interpretacion: 'Total Independencia' },
  error: null,
};

describe('FilaEvaluacion', () => {
  function crear(evaluacion: ResumenTest = BASE, deshabilitada = false) {
    const fixture = TestBed.createComponent(FilaEvaluacion);
    fixture.componentRef.setInput('evaluacion', evaluacion);
    fixture.componentRef.setInput('deshabilitada', deshabilitada);
    return fixture;
  }
  const botones = (fixture: ReturnType<typeof crear>) =>
    Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('button'));

  it('emite la vista elegida al pulsar Test o Histórico', async () => {
    const fixture = crear();
    const vistas: string[] = [];
    fixture.componentInstance.abrir.subscribe((vista) => vistas.push(vista));
    await fixture.whenStable();
    botones(fixture)[0].click();
    botones(fixture)[1].click();
    expect(vistas).toEqual(['formulario', 'historial']);
  });

  it('deshabilita los botones mientras se abre otro test', async () => {
    const fixture = crear(BASE, true);
    await fixture.whenStable();
    expect(botones(fixture).every((boton) => boton.disabled)).toBe(true);
  });

  it('muestra el último resultado del paciente', async () => {
    const fixture = crear();
    await fixture.whenStable();
    const texto = (fixture.nativeElement as HTMLElement).textContent!;
    expect(texto).toContain('Último: 06/12/2026');
    expect(texto).toContain('Total Independencia');
    expect(texto).toContain('(6)');
  });

  it('sin registros avisa y deja solo el Test: no hay histórico que ver', async () => {
    const fixture = crear({ ...BASE, estado: 'sin_registros', tieneRegistros: false, ultimo: null });
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Sin registros');
    expect(botones(fixture)[0].disabled).toBe(false);
    expect(botones(fixture)[1].disabled).toBe(true);
  });

  it('con el servicio caído avisa y deshabilita ambos botones', async () => {
    const fixture = crear({ ...BASE, estado: 'no_disponible', tieneRegistros: null, ultimo: null });
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Servicio no disponible');
    expect(botones(fixture).every((boton) => boton.disabled)).toBe(true);
  });
});
