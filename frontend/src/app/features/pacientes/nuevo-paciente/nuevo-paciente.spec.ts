import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { MARTA } from '../pacientes.fixture';
import { PacientesService } from '../pacientes.service';
import { NuevoPaciente } from './nuevo-paciente';

describe('NuevoPaciente', () => {
  const crear = vi.fn();
  let fixture: ComponentFixture<NuevoPaciente>;
  let navegar: ReturnType<typeof vi.spyOn>;

  beforeEach(async () => {
    crear.mockReset();
    await TestBed.configureTestingModule({
      imports: [NuevoPaciente],
      providers: [provideRouter([]), { provide: PacientesService, useValue: { crear } }],
    }).compileComponents();
    navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(NuevoPaciente);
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
