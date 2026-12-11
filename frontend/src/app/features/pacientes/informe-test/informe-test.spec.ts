import { TestBed } from '@angular/core/testing';
import { INFORME } from '../informe.fixture';
import { TestInforme } from '../informes.service';
import { InformeTest } from './informe-test';

describe('InformeTest', () => {
  const [katz, lawton, mmse] = INFORME.tests;

  function crear(test: TestInforme) {
    const fixture = TestBed.createComponent(InformeTest);
    fixture.componentRef.setInput('test', test);
    return fixture;
  }
  const raiz = (fixture: ReturnType<typeof crear>) => fixture.nativeElement as HTMLElement;
  const celdas = (fila: Element) => Array.from(fila.querySelectorAll('td')).map((celda) => celda.textContent!.trim());

  it('con registros muestra el nombre y una tabla con una fila por registro', async () => {
    const fixture = crear(katz);
    await fixture.whenStable();
    expect(raiz(fixture).querySelector('h3')!.textContent!.trim()).toBe('Índice de Katz');
    const encabezados = Array.from(raiz(fixture).querySelectorAll('th')).map((th) => th.textContent!.trim());
    expect(encabezados).toEqual(['Fecha', 'Resultado', 'Interpretación']);
    const filas = Array.from(raiz(fixture).querySelectorAll('tbody tr'));
    expect(filas.length).toBe(3);
    expect(celdas(filas[0])).toEqual(['01/12/2026', '6/6', 'Independiente · A']);
    expect(celdas(filas[1])[0]).toBe('01/09/2026');
    expect(celdas(filas[2])[0]).toBe('01/06/2026');
  });

  it('sin registros lo avisa y no dibuja la tabla', async () => {
    const fixture = crear(lawton);
    await fixture.whenStable();
    expect(raiz(fixture).textContent).toContain('Sin registros');
    expect(raiz(fixture).querySelector('table')).toBeNull();
  });

  it('con registros pero sin filas en el historial avisa «Sin registros» y no dibuja la tabla', async () => {
    const fixture = crear({ ...katz, historial: [] });
    await fixture.whenStable();
    expect(raiz(fixture).textContent).toContain('Sin registros');
    expect(raiz(fixture).querySelector('table')).toBeNull();
  });

  it('con el servicio caído avisa que el informe está incompleto', async () => {
    const fixture = crear(mmse);
    await fixture.whenStable();
    expect(raiz(fixture).textContent).toContain('No se pudo consultar este test; el informe está incompleto');
    expect(raiz(fixture).querySelector('table')).toBeNull();
  });

  it('una fila sin resultado muestra guiones y nunca null ni undefined', async () => {
    const fixture = crear({
      ...katz,
      historial: [{ idTest: 9, fechaCreacion: '2026-12-01', resultado: null }],
    });
    await fixture.whenStable();
    const fila = raiz(fixture).querySelector('tbody tr')!;
    expect(celdas(fila)).toEqual(['01/12/2026', '—', '—']);
    const texto = raiz(fixture).textContent!;
    expect(texto).not.toContain('null');
    expect(texto).not.toContain('undefined');
  });
});
