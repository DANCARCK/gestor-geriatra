import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { Lista } from './lista';
import { Nuevo } from './nuevo';
import { Paciente, PacientesService } from './pacientes.service';

const MARTA: Paciente = {
  folioPaciente: 'GMSMARTA00001',
  nombre: 'Marta',
  apellidos: 'Ruiz',
  fechaNacimiento: '1950-03-02',
  sexo: 'femenino',
  edad: 76,
};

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

describe('Lista', () => {
  it('muestra los pacientes y enlaza al detalle por folioPaciente', async () => {
    await TestBed.configureTestingModule({
      imports: [Lista],
      providers: [provideRouter([]), { provide: PacientesService, useValue: { listar: () => of([MARTA]) } }],
    }).compileComponents();
    const fixture = TestBed.createComponent(Lista);
    await fixture.whenStable();
    const html = fixture.nativeElement as HTMLElement;
    expect(html.textContent).toContain('Marta Ruiz');
    expect(html.querySelector('a[href="/pacientes/GMSMARTA00001"]')).not.toBeNull();
    expect(html.querySelector('a[href="/pacientes/nuevo"]')).not.toBeNull();
  });

  it('indica cuando no hay pacientes', async () => {
    await TestBed.configureTestingModule({
      imports: [Lista],
      providers: [provideRouter([]), { provide: PacientesService, useValue: { listar: () => of([]) } }],
    }).compileComponents();
    const fixture = TestBed.createComponent(Lista);
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Aún no tienes pacientes');
  });

  describe('con varios pacientes', () => {
    const JORGE: Paciente = { ...MARTA, folioPaciente: 'GMSJORGE00002', nombre: 'Jorge', apellidos: 'Pérez', sexo: 'masculino', edad: 82 };
    let fixture: ComponentFixture<Lista>;

    const html = () => fixture.nativeElement as HTMLElement;
    const buscar = (texto: string) => {
      const campo = html().querySelector<HTMLInputElement>('input[type="search"]')!;
      campo.value = texto;
      campo.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    };
    const folios = () => Array.from(html().querySelectorAll('li a')).map((a) => a.getAttribute('href'));

    beforeEach(async () => {
      await TestBed.configureTestingModule({
        imports: [Lista],
        providers: [provideRouter([]), { provide: PacientesService, useValue: { listar: () => of([MARTA, JORGE]) } }],
      }).compileComponents();
      fixture = TestBed.createComponent(Lista);
      await fixture.whenStable();
    });

    it('cada fila muestra el folio, la edad y el sexo', () => {
      const fila = html().querySelector('li a[href="/pacientes/GMSMARTA00001"]')!.textContent!;
      expect(fila).toContain('Folio: GMSMARTA00001, 76 años, femenino');
    });

    it('el buscador filtra por nombre, sin acentos ni mayúsculas', () => {
      buscar('PEREZ');
      expect(folios()).toEqual(['/pacientes/GMSJORGE00002']);
    });

    it('el buscador filtra por folio', () => {
      buscar('marta0');
      expect(folios()).toEqual(['/pacientes/GMSMARTA00001']);
    });

    it('indica cuando nadie coincide y vuelve a mostrar todos al borrar la búsqueda', () => {
      buscar('zzzz');
      expect(html().textContent).toContain('Sin resultados');
      expect(folios()).toEqual([]);
      buscar('');
      expect(folios()).toHaveLength(2);
    });
  });
});

describe('Nuevo', () => {
  const crear = vi.fn();
  let fixture: ComponentFixture<Nuevo>;
  let navegar: ReturnType<typeof vi.spyOn>;

  beforeEach(async () => {
    crear.mockReset();
    await TestBed.configureTestingModule({
      imports: [Nuevo],
      providers: [provideRouter([]), { provide: PacientesService, useValue: { crear } }],
    }).compileComponents();
    navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(Nuevo);
    fixture.detectChanges();
  });

  function enviar(cambio: Record<string, string> = {}): void {
    const valores = { nombre: 'Marta', apellidos: 'Ruiz', fechaNacimiento: '1950-03-02', sexo: 'femenino', ...cambio };
    for (const [control, valor] of Object.entries(valores)) {
      const campo = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement | HTMLSelectElement>(
        `[formControlName="${control}"]`,
      )!;
      campo.value = valor;
      campo.dispatchEvent(new Event(campo instanceof HTMLSelectElement ? 'change' : 'input'));
    }
    (fixture.nativeElement as HTMLElement).querySelector('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
  }

  it('el alta navega al detalle del paciente creado', () => {
    crear.mockReturnValue(of(MARTA));
    enviar();
    expect(crear).toHaveBeenCalledWith({ nombre: 'Marta', apellidos: 'Ruiz', fechaNacimiento: '1950-03-02', sexo: 'femenino' });
    expect(navegar).toHaveBeenCalledWith(['/pacientes', 'GMSMARTA00001']);
  });

  it('rechaza una fecha de nacimiento futura antes de enviar', () => {
    enviar({ fechaNacimiento: '2999-01-01' });
    expect(crear).not.toHaveBeenCalled();
    expect((fixture.nativeElement as HTMLElement).querySelector('[role="alert"]')).not.toBeNull();
  });

  it('no envía con el nombre vacío', () => {
    enviar({ nombre: '' });
    expect(crear).not.toHaveBeenCalled();
  });
});
