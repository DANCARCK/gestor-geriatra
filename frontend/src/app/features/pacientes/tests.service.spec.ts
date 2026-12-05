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
});
