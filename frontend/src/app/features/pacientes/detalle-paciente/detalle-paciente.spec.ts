import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { MARTA } from '../pacientes.fixture';
import { PacientesService } from '../pacientes.service';
import { ResumenPaciente, ResumenTest, TestsService } from '../tests.service';
import { DetallePaciente } from './detalle-paciente';

const test = (tipoTest: string, nombre: string, estado: ResumenTest['estado'] = 'sin_registros'): ResumenTest => ({
  tipoTest,
  nombre,
  estado,
  tieneRegistros: estado === 'no_disponible' ? null : estado === 'con_registros',
  ultimo: estado === 'con_registros' ? { idTest: 1, fechaCreacion: '2026-12-06', resultado: 6, interpretacion: 'Total Independencia' } : null,
  error: null,
});

const RESUMEN: ResumenPaciente = {
  idPaciente: 'GMSMARTA00001',
  idGeriatra: 'GMSG1',
  tests: [
    test('katz', 'Katz', 'con_registros'),
    test('lawton', 'Lawton', 'con_registros'),
    test('sppb', 'SPPB'),
    test('minicog', 'MiniCog'),
    test('mmse', 'MMSE'),
    test('diaz-veiga', 'Díaz-Veiga', 'no_disponible'),
  ],
};

describe('DetallePaciente', () => {
  const obtener = vi.fn();
  const abrir = vi.fn();
  const resumen = vi.fn();
  let fixture: ComponentFixture<DetallePaciente>;
  let ventana: { location: { href: string }; close: ReturnType<typeof vi.fn>; opener: unknown };

  const html = () => fixture.nativeElement as HTMLElement;
  const filaTest = (nombre: string) =>
    Array.from(html().querySelectorAll('li')).find((fila) => fila.querySelector('.test-nombre')?.textContent?.trim() === nombre);
  const botonTest = (nombre: string, accion: 'Test' | 'Histórico' = 'Test') =>
    Array.from(filaTest(nombre)?.querySelectorAll('button') ?? []).find(
      (b) => b.textContent?.trim() === accion,
    ) as HTMLButtonElement;
  const escribirBusqueda = (texto: string) => {
    const campo = html().querySelector<HTMLInputElement>('input[type="search"]')!;
    campo.value = texto;
    campo.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };

  async function crear(): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [DetallePaciente],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ folioPaciente: 'GMSMARTA00001' }) } } },
        { provide: PacientesService, useValue: { obtener } },
        { provide: TestsService, useValue: { abrir, resumen } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(DetallePaciente);
    fixture.detectChanges();
  }

  beforeEach(() => {
    obtener.mockReset().mockReturnValue(of(MARTA));
    abrir.mockReset();
    resumen.mockReset().mockReturnValue(of(RESUMEN));
    ventana = { location: { href: '' }, close: vi.fn(), opener: 'ventana-original' };
    vi.spyOn(window, 'open').mockReturnValue(ventana as unknown as Window);
  });

  afterEach(() => vi.restoreAllMocks());

  it('muestra el paciente y, por cada test, las opciones Test e Histórico', async () => {
    await crear();
    expect(html().textContent).toContain('Marta Ruiz');
    for (const nombre of ['Katz', 'Lawton', 'SPPB', 'MiniCog', 'MMSE']) {
      expect(botonTest(nombre, 'Test')).toBeDefined();
      expect(botonTest(nombre, 'Histórico')).toBeDefined();
    }
  });

  it('la lista sale del resumen del gateway: un test nuevo aparece sin cambiar el gestor', async () => {
    await crear();
    expect(resumen).toHaveBeenCalledWith('GMSMARTA00001');
    expect(filaTest('Díaz-Veiga')).toBeDefined();
  });

  it('muestra el último resultado y bloquea el histórico donde no hay registros o el servicio no responde', async () => {
    await crear();
    expect(filaTest('Katz')!.textContent).toContain('Total Independencia');
    expect(filaTest('SPPB')!.textContent).toContain('Sin registros');
    expect(botonTest('SPPB', 'Histórico').disabled).toBe(true);
    expect(botonTest('SPPB', 'Test').disabled).toBe(false);
    expect(botonTest('Katz', 'Histórico').disabled).toBe(false);
    expect(botonTest('Díaz-Veiga', 'Test').disabled).toBe(true);
  });

  it('si el resumen falla muestra el error y permite reintentar', async () => {
    resumen.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 502, error: { msg: 'No se pudo contactar al servicio de tests' } })));
    await crear();
    expect(html().textContent).toContain('servicio de tests');
    expect(filaTest('Katz')).toBeUndefined();
    Array.from(html().querySelectorAll('button')).find((b) => b.textContent?.trim() === 'Reintentar')!.click();
    fixture.detectChanges();
    expect(resumen).toHaveBeenCalledTimes(2);
    expect(filaTest('Katz')).toBeDefined();
  });

  it('muestra debajo del nombre folio, género, nacimiento y edad rotulados, con el enlace de volver explícito', async () => {
    await crear();
    expect(html().querySelector('.linea-titulo .dato-folio')).toBeNull();
    const datos = html().querySelector('app-datos-paciente .datos-paciente')!.textContent!;
    expect(datos).toContain('Folio: GMSMARTA00001');
    expect(datos).toContain('Fecha de nacimiento:');
    expect(datos).toContain('1950');
    expect(datos).toContain('Edad: 76 años');
    expect(datos).toContain('Género: femenino');
    expect(html().querySelector('a.volver')?.textContent).toContain('Volver al listado de pacientes');
    expect(html().querySelector('dl')).toBeNull();
  });

  it('ofrece "Generar informe" como enlace al informe del paciente', async () => {
    await crear();
    const enlace = Array.from(html().querySelectorAll('a')).find((a) => a.textContent?.trim() === 'Generar informe')!;
    expect(enlace).toBeDefined();
    expect(enlace.getAttribute('href')).toMatch(/\/pacientes\/GMSMARTA00001\/informe$/);
  });

  it('el buscador filtra las evaluaciones por nombre o identificador, sin acentos', async () => {
    await crear();
    escribirBusqueda('diaz');
    expect(filaTest('Díaz-Veiga')).toBeDefined();
    expect(filaTest('MMSE')).toBeUndefined();
    expect(filaTest('Katz')).toBeUndefined();

    escribirBusqueda('LAWTON');
    expect(filaTest('Lawton')).toBeDefined();
    expect(filaTest('MMSE')).toBeUndefined();
  });

  it('indica cuando ninguna evaluación coincide con la búsqueda', async () => {
    await crear();
    escribirBusqueda('zzzz');
    expect(html().textContent).toContain('Sin resultados');
    expect(html().querySelector('ul')).toBeNull();
  });

  it('Histórico pide la vista del historial y abre la URL recibida', async () => {
    const respuesta = new Subject<{ url: string }>();
    abrir.mockReturnValue(respuesta);
    await crear();

    botonTest('Lawton', 'Histórico').click();
    expect(abrir).toHaveBeenCalledWith('lawton', 'GMSMARTA00001', 'historial');

    respuesta.next({ url: 'http://shell/lawton/historial/b#codigo=xyz' });
    expect(ventana.location.href).toBe('http://shell/lawton/historial/b#codigo=xyz');
  });

  it('muestra "Paciente no encontrado" con 404', async () => {
    obtener.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 404, error: { msg: 'Paciente no encontrado' } })));
    await crear();
    expect(html().querySelector('[role="alert"]')?.textContent).toContain('Paciente no encontrado');
  });

  it('abre la ventana en el clic y le asigna la URL al llegar la respuesta', async () => {
    const respuesta = new Subject<{ url: string }>();
    abrir.mockReturnValue(respuesta);
    await crear();

    botonTest('Katz').click();
    expect(window.open).toHaveBeenCalledTimes(1);
    expect(ventana.opener).toBeNull();
    expect(ventana.location.href).toBe('');
    expect(abrir).toHaveBeenCalledWith('katz', 'GMSMARTA00001', 'formulario');

    respuesta.next({ url: 'http://shell/katz/form/a/b#codigo=xyz' });
    expect(ventana.location.href).toBe('http://shell/katz/form/a/b#codigo=xyz');
  });

  it('un error al abrir el test cierra la ventana y muestra el mensaje', async () => {
    abrir.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 404, error: { msg: 'Paciente no encontrado' } })));
    await crear();
    botonTest('Lawton').click();
    fixture.detectChanges();
    expect(ventana.close).toHaveBeenCalled();
    expect(html().querySelector('[role="alert"]')?.textContent).toContain('Paciente no encontrado');
  });

  it('un 502 muestra que el servicio de tests no está disponible', async () => {
    abrir.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 502, error: { msg: 'No se pudo contactar al servicio de tests' } })));
    await crear();
    botonTest('MMSE').click();
    fixture.detectChanges();
    expect(ventana.close).toHaveBeenCalled();
    expect(html().querySelector('[role="alert"]')?.textContent).toContain('servicio de tests');
  });

  it('con doble clic abre una sola ventana y una sola petición', async () => {
    abrir.mockReturnValue(new Subject());
    await crear();
    botonTest('Katz').click();
    botonTest('Katz').click();
    expect(window.open).toHaveBeenCalledTimes(1);
    expect(abrir).toHaveBeenCalledTimes(1);
  });

  it('si el navegador bloquea la ventana no llama al backend y avisa', async () => {
    (window.open as ReturnType<typeof vi.fn>).mockReturnValue(null);
    await crear();
    botonTest('Katz').click();
    fixture.detectChanges();
    expect(abrir).not.toHaveBeenCalled();
    expect(html().querySelector('[role="alert"]')?.textContent).toContain('ventanas emergentes');
  });
});
