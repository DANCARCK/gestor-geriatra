import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { TestsService } from './tests.service';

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

  it('catalogo consulta los tests habilitados en el gateway', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const controlador = TestBed.inject(HttpTestingController);
    let recibido: unknown;
    TestBed.inject(TestsService).catalogo().subscribe((catalogo) => (recibido = catalogo));
    const peticion = controlador.expectOne('/api/tests/catalogo');
    expect(peticion.request.method).toBe('GET');
    const cuerpo = { total: 1, disponibles: 1, tests: [{ tipoTest: 'katz', nombre: 'Índice de Katz', disponible: true }] };
    peticion.flush(cuerpo);
    expect(recibido).toEqual(cuerpo);
    controlador.verify();
  });

  it('resumen pide todos los tests del paciente o solo los indicados', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const controlador = TestBed.inject(HttpTestingController);
    const servicio = TestBed.inject(TestsService);

    servicio.resumen('GMSMARTA00001').subscribe();
    const todos = controlador.expectOne('/api/tests/resumen/GMSMARTA00001');
    expect(todos.request.method).toBe('GET');
    expect(todos.request.params.keys()).toEqual([]);
    todos.flush({ idPaciente: 'x', idGeriatra: 'y', tests: [] });

    servicio.resumen('GMSMARTA00001', ['katz', 'mmse']).subscribe();
    const algunos = controlador.expectOne((r) => r.url === '/api/tests/resumen/GMSMARTA00001');
    expect(algunos.request.params.get('tests')).toBe('katz,mmse');
    algunos.flush({ idPaciente: 'x', idGeriatra: 'y', tests: [] });
    controlador.verify();
  });
});
