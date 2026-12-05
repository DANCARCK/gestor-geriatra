import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { Detalle } from './detalle';
import { Paciente, PacientesService } from './pacientes.service';
import { TestsService } from './tests.service';

const MARTA: Paciente = {
  folioPaciente: 'GMSMARTA00001',
  nombre: 'Marta',
  apellidos: 'Ruiz',
  fechaNacimiento: '1950-03-02',
  sexo: 'femenino',
  edad: 76,
};

describe('TestsService', () => {
  it('abrir hace POST con el tipo de test y la clave del paciente', () => {
    document.cookie = 'csrftoken=prueba; Path=/';
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const controlador = TestBed.inject(HttpTestingController);
    TestBed.inject(TestsService).abrir('katz', 'GMSMARTA00001').subscribe();
    const peticion = controlador.expectOne('/api/tests/acceso');
    expect(peticion.request.method).toBe('POST');
    expect(peticion.request.body).toEqual({ tipoTest: 'katz', folioPaciente: 'GMSMARTA00001', vista: 'formulario' });
    peticion.flush({ url: 'http://shell/katz' });
    controlador.verify();
    document.cookie = 'csrftoken=; Max-Age=0; Path=/';
  });

  it('abrir puede pedir la vista del historial', () => {
    document.cookie = 'csrftoken=prueba; Path=/';
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const controlador = TestBed.inject(HttpTestingController);
    TestBed.inject(TestsService).abrir('lawton', 'GMSMARTA00001', 'historial').subscribe();
    const peticion = controlador.expectOne('/api/tests/acceso');
    expect(peticion.request.body).toEqual({ tipoTest: 'lawton', folioPaciente: 'GMSMARTA00001', vista: 'historial' });
    peticion.flush({ url: 'http://shell/lawton/historial/x' });
    controlador.verify();
    document.cookie = 'csrftoken=; Max-Age=0; Path=/';
  });
});

describe('Detalle', () => {
  const obtener = vi.fn();
  const abrir = vi.fn();
  let fixture: ComponentFixture<Detalle>;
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
      imports: [Detalle],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ folioPaciente: 'GMSMARTA00001' }) } } },
        { provide: PacientesService, useValue: { obtener } },
        { provide: TestsService, useValue: { abrir } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(Detalle);
    fixture.detectChanges();
  }

  beforeEach(() => {
    obtener.mockReset().mockReturnValue(of(MARTA));
    abrir.mockReset();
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

  it('muestra el folio junto al nombre y debajo nacimiento, edad y género rotulados, con el enlace de volver explícito', async () => {
    await crear();
    const folio = html().querySelector('.dato-folio')!;
    expect(folio.textContent).toContain('Folio:');
    expect(folio.querySelector('strong')!.textContent).toBe('GMSMARTA00001');
    const datos = html().querySelector('.datos-paciente')!.textContent!;
    expect(datos).toContain('Fecha de nacimiento:');
    expect(datos).toContain('1950');
    expect(datos).toContain('Edad: 76 años');
    expect(datos).toContain('Género: femenino');
    expect(html().querySelector('a.volver')?.textContent).toContain('Volver al listado de pacientes');
    expect(html().querySelector('dl')).toBeNull();
  });

  it('el buscador filtra las evaluaciones por nombre o descripción, sin acentos', async () => {
    await crear();
    escribirBusqueda('evaluacion');
    expect(filaTest('MMSE')).toBeDefined();
    expect(filaTest('MiniCog')).toBeUndefined();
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
