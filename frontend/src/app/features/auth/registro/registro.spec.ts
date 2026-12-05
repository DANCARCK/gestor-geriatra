import { HttpClient, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Registro } from './registro';

const DATOS_VALIDOS = {
  email: 'nuevo@example.com',
  contrasena: 'clave-segura-123',
  cedulaProfesional: '12345678',
  nombre: 'Luis',
  apellidos: 'Perez',
  fechaNacimiento: '1980-05-10',
  sexo: 'masculino',
} as const;

describe('Registro', () => {
  let fixture: ComponentFixture<Registro>;
  let controlador: HttpTestingController;

  beforeEach(async () => {
    document.cookie = 'csrftoken=prueba; Path=/';
    await TestBed.configureTestingModule({
      imports: [Registro],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    controlador = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(Registro);
    fixture.detectChanges();
  });

  afterEach(() => {
    controlador.verify();
    document.cookie = 'csrftoken=; Max-Age=0; Path=/';
  });

  function enviar(datos: Record<string, string>): void {
    for (const [control, valor] of Object.entries(datos)) {
      const campo = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement | HTMLSelectElement>(
        `[formControlName="${control}"]`,
      )!;
      campo.value = valor;
      campo.dispatchEvent(new Event(campo instanceof HTMLSelectElement ? 'change' : 'input'));
    }
    (fixture.nativeElement as HTMLElement).querySelector('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
  }

  function texto(): string {
    return (fixture.nativeElement as HTMLElement).textContent ?? '';
  }

  it('manda la solicitud con los datos y muestra que quedó pendiente con 201', () => {
    enviar(DATOS_VALIDOS);
    const peticion = controlador.expectOne('/api/cuentas/solicitudes');
    expect(peticion.request.method).toBe('POST');
    expect(peticion.request.body).toEqual(DATOS_VALIDOS);
    peticion.flush({}, { status: 201, statusText: 'Created' });
    fixture.detectChanges();
    expect(texto()).toContain('pendiente de revisión');
  });

  it('muestra el msg del backend con 400', () => {
    enviar(DATOS_VALIDOS);
    controlador
      .expectOne('/api/cuentas/solicitudes')
      .flush({ msg: 'No se pudo registrar la solicitud' }, { status: 400, statusText: 'Bad Request' });
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('[role="alert"]')?.textContent).toContain(
      'No se pudo registrar la solicitud',
    );
  });

  it.each([
    ['correo inválido', { email: 'no-es-correo' }],
    ['contraseña de menos de 12 caracteres', { contrasena: 'corta-123' }],
    ['cédula de 6 caracteres', { cedulaProfesional: '123456' }],
    ['cédula de 10 caracteres', { cedulaProfesional: '1234567890' }],
    ['fecha vacía', { fechaNacimiento: '' }],
    ['nombre vacío', { nombre: '' }],
  ])('no envía con %s', (_descripcion, cambio) => {
    enviar({ ...DATOS_VALIDOS, ...cambio });
    controlador.expectNone('/api/cuentas/solicitudes');
    expect((fixture.nativeElement as HTMLElement).querySelector('[role="alert"]')).not.toBeNull();
  });

  it('con doble envío manda una sola petición', () => {
    enviar(DATOS_VALIDOS);
    enviar(DATOS_VALIDOS);
    controlador.expectOne('/api/cuentas/solicitudes');
  });
});
