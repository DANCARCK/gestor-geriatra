import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MARTA } from './pacientes.fixture';
import { PacientesService } from './pacientes.service';

describe('PacientesService', () => {
  let servicio: PacientesService;
  let controlador: HttpTestingController;

  beforeEach(() => {
    document.cookie = 'csrftoken=prueba; Path=/';
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    servicio = TestBed.inject(PacientesService);
    controlador = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    controlador.verify();
    document.cookie = 'csrftoken=; Max-Age=0; Path=/';
  });

  it('listar usa GET /api/pacientes', () => {
    servicio.listar().subscribe();
    const peticion = controlador.expectOne('/api/pacientes');
    expect(peticion.request.method).toBe('GET');
    peticion.flush([]);
  });

  it('obtener usa la folioPaciente en la ruta', () => {
    servicio.obtener('GMSMARTA00001').subscribe();
    controlador.expectOne('/api/pacientes/GMSMARTA00001').flush(MARTA);
  });

  it('crear usa POST con los campos y sin folioPaciente', () => {
    const datos = { nombre: 'Marta', apellidos: 'Ruiz', fechaNacimiento: '1950-03-02', sexo: 'femenino' as const };
    servicio.crear(datos).subscribe();
    const peticion = controlador.expectOne('/api/pacientes');
    expect(peticion.request.method).toBe('POST');
    expect(peticion.request.body).toEqual(datos);
    peticion.flush(MARTA);
  });
});
