import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { INFORME } from '../informe.fixture';
import { Informe, InformesService } from '../informes.service';
import { MARTA } from '../pacientes.fixture';
import { InformePaciente } from './informe-paciente';

const falloDelGateway = () =>
  throwError(() => new HttpErrorResponse({ status: 502, error: { msg: 'No se pudo contactar al servicio de tests' } }));

describe('InformePaciente', () => {
  const obtener = vi.fn();
  let fixture: ComponentFixture<InformePaciente>;

  const html = () => fixture.nativeElement as HTMLElement;
  const boton = (texto: string) =>
    Array.from(html().querySelectorAll('button')).find((b) => b.textContent?.includes(texto)) as HTMLButtonElement;
  const celdas = (fila: Element) => Array.from(fila.querySelectorAll('th, td')).map((celda) => celda.textContent!.trim());
  const aviso = () => html().querySelector('[role="alert"]');

  async function crear(): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [InformePaciente],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ folioPaciente: 'GMSMARTA00001' }) } } },
        { provide: InformesService, useValue: { obtener } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(InformePaciente);
    fixture.detectChanges();
  }

  beforeEach(() => {
    obtener.mockReset().mockReturnValue(of(INFORME));
  });

  afterEach(() => vi.restoreAllMocks());

  it('muestra la hoja con título, identificación, geriatra, pie y un bloque de histórico por test', async () => {
    await crear();
    expect(obtener).toHaveBeenCalledWith('GMSMARTA00001');
    expect(html().querySelector('.hoja h1')!.textContent!.trim()).toBe('Informe sobre la capacidad funcional');
    const hoja = html().querySelector('.hoja')!.textContent!;
    expect(hoja).toContain('Evaluación integral geriátrica');
    expect(hoja).toContain('Marta Ruiz');
    expect(hoja).toContain('GMSMARTA00001');
    expect(hoja).toContain('02/03/1950');
    expect(hoja).toContain('76 años');
    expect(hoja).toContain('femenino');
    expect(hoja).toContain('Luis Herrera');
    expect(hoja).toContain('1234567');
    expect(hoja).toContain('Documento confidencial');
    expect(hoja).toMatch(/Generado el \d{2}\/\d{2}\/\d{4} \d{2}:\d{2}/);
    const secciones = Array.from(html().querySelectorAll('.hoja h2')).map((h) => h.textContent!.trim());
    expect(secciones).toEqual([
      '1. Identificación del paciente',
      '2. Geriatra responsable',
      '3. Resumen de evaluaciones',
      '4. Histórico por test',
    ]);
    expect(html().querySelectorAll('app-informe-test').length).toBe(1);
  });

  it('el resumen solo incluye los tests con registros: último registro, resultado, interpretación y cambio', async () => {
    await crear();
    const encabezados = Array.from(html().querySelectorAll('table.resumen th[scope="col"]')).map((th) => th.textContent!.trim());
    expect(encabezados).toEqual(['Test', 'Último registro', 'Resultado', 'Interpretación', 'Cambio']);
    const filas = Array.from(html().querySelectorAll('table.resumen tbody tr'));
    expect(filas.length).toBe(1);
    expect(celdas(filas[0])).toEqual(['Índice de Katz', '01/12/2026', '6/6', 'Independiente · A', '+1']);
  });

  it('no dibuja los tests sin registros ni los que no se pudieron consultar, solo avisa una vez cuántos no se consultaron', async () => {
    await crear();
    const hoja = html().querySelector('.hoja')!.textContent!;
    expect(hoja).not.toContain('Escala de Lawton');
    expect(hoja).not.toContain('Mini-Mental (MMSE)');
    expect(hoja).not.toContain('Sin registros');
    expect(hoja).not.toContain('No se pudo consultar este test');
    const avisos = html().querySelectorAll('.aviso-incompleto');
    expect(avisos.length).toBe(1);
    expect(avisos[0].textContent).toContain('1 evaluación no se pudo consultar. Actualiza el informe');
    expect(hoja).not.toContain('Informe incompleto');
    expect(html().querySelector('.nota-final')).toBeNull();
  });

  it('si se consultaron todos los tests cierra con la nota de informe completado en lugar del aviso', async () => {
    obtener.mockReturnValue(of({ ...INFORME, tests: INFORME.tests.filter((test) => test.estado !== 'no_disponible') }));
    await crear();
    expect(html().querySelector('.aviso-incompleto')).toBeNull();
    const notas = html().querySelectorAll('.nota-final');
    expect(notas.length).toBe(1);
    expect(notas[0].textContent!.trim()).toBe('Informe completado, no hay registro de otros tests realizados');
    expect(html().querySelectorAll('app-informe-test').length).toBe(1);
  });

  it('si ningún test tiene registros muestra el estado vacío y no dibuja resumen ni histórico', async () => {
    obtener.mockReturnValue(of({ ...INFORME, tests: INFORME.tests.filter((test) => test.estado === 'sin_registros') }));
    await crear();
    expect(html().textContent).toContain('Sin evaluaciones registradas');
    expect(html().querySelector('table.resumen')).toBeNull();
    expect(html().querySelector('app-informe-test')).toBeNull();
    expect(html().querySelector('.aviso-incompleto')).toBeNull();
    expect(html().querySelector('.nota-final')).toBeNull();
    expect(html().querySelector('.hoja h1')!.textContent).toContain('Informe sobre la capacidad funcional');
  });

  it('sin tests habilitados muestra el estado vacío y no dibuja resumen ni histórico', async () => {
    obtener.mockReturnValue(of({ ...INFORME, tests: [] }));
    await crear();
    expect(html().textContent).toContain('No hay evaluaciones habilitadas');
    expect(html().querySelector('table.resumen')).toBeNull();
    expect(html().querySelector('app-informe-test')).toBeNull();
    expect(html().querySelector('.hoja h1')!.textContent).toContain('Informe sobre la capacidad funcional');
  });

  it('mientras carga avisa, y no ofrece imprimir ni actualizar sin informe', async () => {
    obtener.mockReturnValue(new Subject());
    await crear();
    expect(html().querySelector('[role="status"]')!.textContent).toContain('Cargando informe');
    expect(html().querySelector('.hoja')).toBeNull();
    expect(boton('Imprimir / guardar PDF').disabled).toBe(true);
    expect(boton('Actualizar informe').disabled).toBe(true);
  });

  it('si la carga inicial falla muestra el error y permite reintentar', async () => {
    obtener.mockReturnValueOnce(falloDelGateway());
    await crear();
    expect(aviso()!.textContent).toContain('servicio de tests');
    expect(html().querySelector('.hoja')).toBeNull();
    boton('Reintentar').click();
    fixture.detectChanges();
    expect(obtener).toHaveBeenCalledTimes(2);
    expect(html().querySelector('.hoja h1')).not.toBeNull();
    expect(aviso()).toBeNull();
  });

  it('Actualizar informe vuelve a pedirlo, conserva el anterior mientras espera y ignora un segundo clic', async () => {
    const segunda = new Subject<Informe>();
    obtener.mockReturnValueOnce(of(INFORME)).mockReturnValueOnce(segunda);
    await crear();

    boton('Actualizar informe').click();
    fixture.detectChanges();
    expect(obtener).toHaveBeenCalledTimes(2);
    expect(html().textContent).toContain('Marta Ruiz');
    expect(boton('Actualizar informe').disabled).toBe(true);

    boton('Actualizar informe').click();
    (fixture.componentInstance as unknown as { actualizar(): void }).actualizar();
    expect(obtener).toHaveBeenCalledTimes(2);

    segunda.next({ ...INFORME, paciente: { ...MARTA, nombre: 'Marta Elena' } });
    segunda.complete();
    fixture.detectChanges();
    expect(html().textContent).toContain('Marta Elena Ruiz');
    expect(boton('Actualizar informe').disabled).toBe(false);
  });

  it('un error al actualizar muestra el aviso pero conserva el informe anterior', async () => {
    obtener.mockReturnValueOnce(of(INFORME)).mockReturnValueOnce(falloDelGateway());
    await crear();
    boton('Actualizar informe').click();
    fixture.detectChanges();
    expect(aviso()!.textContent).toContain('servicio de tests');
    expect(html().textContent).toContain('Marta Ruiz');
    expect(html().querySelectorAll('app-informe-test').length).toBe(1);
    expect(boton('Reintentar')).toBeUndefined();
    expect(boton('Actualizar informe').disabled).toBe(false);
  });

  it('Imprimir / guardar PDF llama a window.print', async () => {
    const imprimir = vi.spyOn(window, 'print').mockImplementation(() => undefined);
    await crear();
    expect(boton('Imprimir / guardar PDF').disabled).toBe(false);
    boton('Imprimir / guardar PDF').click();
    expect(imprimir).toHaveBeenCalledTimes(1);
  });

  it('no imprime mientras no hay informe', async () => {
    const imprimir = vi.spyOn(window, 'print').mockImplementation(() => undefined);
    obtener.mockReturnValue(new Subject());
    await crear();
    boton('Imprimir / guardar PDF').click();
    expect(imprimir).not.toHaveBeenCalled();
  });

  it('enlaza de vuelta al paciente y marca las acciones para ocultarlas al imprimir', async () => {
    await crear();
    expect(html().querySelector('a.volver')!.getAttribute('href')).toMatch(/\/pacientes\/GMSMARTA00001$/);
    expect(html().querySelector('app-encabezado')!.classList.contains('no-imprimir')).toBe(true);
  });
});
