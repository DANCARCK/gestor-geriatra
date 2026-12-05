import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { MARTA } from '../pacientes.fixture';
import { Paciente, PacientesService } from '../pacientes.service';
import { ListaPacientes } from './lista-pacientes';

describe('ListaPacientes', () => {
  it('muestra los pacientes y enlaza al detalle por folioPaciente', async () => {
    await TestBed.configureTestingModule({
      imports: [ListaPacientes],
      providers: [provideRouter([]), { provide: PacientesService, useValue: { listar: () => of([MARTA]) } }],
    }).compileComponents();
    const fixture = TestBed.createComponent(ListaPacientes);
    await fixture.whenStable();
    const html = fixture.nativeElement as HTMLElement;
    expect(html.textContent).toContain('Marta Ruiz');
    expect(html.querySelector('a[href="/pacientes/GMSMARTA00001"]')).not.toBeNull();
    expect(html.querySelector('a[href="/pacientes/nuevo"]')).not.toBeNull();
  });

  it('indica cuando no hay pacientes', async () => {
    await TestBed.configureTestingModule({
      imports: [ListaPacientes],
      providers: [provideRouter([]), { provide: PacientesService, useValue: { listar: () => of([]) } }],
    }).compileComponents();
    const fixture = TestBed.createComponent(ListaPacientes);
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Aún no tienes pacientes');
  });

  describe('con varios pacientes', () => {
    const JORGE: Paciente = { ...MARTA, folioPaciente: 'GMSJORGE00002', nombre: 'Jorge', apellidos: 'Pérez', sexo: 'masculino', edad: 82 };
    let fixture: ComponentFixture<ListaPacientes>;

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
        imports: [ListaPacientes],
        providers: [provideRouter([]), { provide: PacientesService, useValue: { listar: () => of([MARTA, JORGE]) } }],
      }).compileComponents();
      fixture = TestBed.createComponent(ListaPacientes);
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
