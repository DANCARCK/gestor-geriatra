import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { SolicitudesService } from './solicitudes.service';

describe('SolicitudesService', () => {
  let servicio: SolicitudesService;
  let controlador: HttpTestingController;

  beforeEach(() => {
    document.cookie = 'csrftoken=prueba; Path=/';
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    servicio = TestBed.inject(SolicitudesService);
    controlador = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    controlador.verify();
    document.cookie = 'csrftoken=; Max-Age=0; Path=/';
  });

  it('listar pide el estado en la query', () => {
    servicio.listar('aprobada').subscribe();
    const peticion = controlador.expectOne((p) => p.url === '/api/administracion/solicitudes');
    expect(peticion.request.params.get('estado')).toBe('aprobada');
    peticion.flush([]);
  });

  it('aprobar hace POST a la ruta de la clave del geriatra', () => {
    servicio.aprobar('GMSABC').subscribe();
    const peticion = controlador.expectOne('/api/administracion/solicitudes/GMSABC/aprobar');
    expect(peticion.request.method).toBe('POST');
    peticion.flush({});
  });

  it('rechazar manda el motivo', () => {
    servicio.rechazar('GMSABC', 'Cédula no verificable').subscribe();
    const peticion = controlador.expectOne('/api/administracion/solicitudes/GMSABC/rechazar');
    expect(peticion.request.body).toEqual({ motivo: 'Cédula no verificable' });
    peticion.flush({});
  });
});
