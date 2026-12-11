import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { INFORME } from './informe.fixture';
import { Informe, InformesService } from './informes.service';

describe('InformesService', () => {
  it('obtener hace GET al informe del paciente y devuelve el cuerpo', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const controlador = TestBed.inject(HttpTestingController);
    let recibido: Informe | undefined;
    TestBed.inject(InformesService)
      .obtener('GMSMARTA00001')
      .subscribe((informe) => (recibido = informe));
    const peticion = controlador.expectOne('/api/informes/GMSMARTA00001');
    expect(peticion.request.method).toBe('GET');
    peticion.flush(INFORME);
    expect(recibido).toEqual(INFORME);
    controlador.verify();
  });

  it('obtener codifica el folio en la ruta', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const controlador = TestBed.inject(HttpTestingController);
    TestBed.inject(InformesService).obtener('a/b?c#d').subscribe();
    const peticion = controlador.expectOne('/api/informes/a%2Fb%3Fc%23d');
    peticion.flush(INFORME);
    controlador.verify();
  });
});
