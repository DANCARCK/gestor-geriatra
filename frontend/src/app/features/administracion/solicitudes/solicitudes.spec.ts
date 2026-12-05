import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';
import { PENDIENTE } from '../solicitudes.fixture';
import { SolicitudesService } from '../solicitudes.service';
import { Solicitudes } from './solicitudes';

describe('Solicitudes', () => {
  const listar = vi.fn();
  const aprobar = vi.fn();
  const rechazar = vi.fn();
  let fixture: ComponentFixture<Solicitudes>;

  const html = () => fixture.nativeElement as HTMLElement;

  beforeEach(async () => {
    listar.mockReset().mockReturnValue(of([PENDIENTE]));
    aprobar.mockReset();
    rechazar.mockReset();
    await TestBed.configureTestingModule({
      imports: [Solicitudes],
      providers: [{ provide: SolicitudesService, useValue: { listar, aprobar, rechazar } }],
    }).compileComponents();
    fixture = TestBed.createComponent(Solicitudes);
    fixture.detectChanges();
  });

  function boton(texto: string): HTMLButtonElement {
    return Array.from(html().querySelectorAll('button')).find((b) => b.textContent?.includes(texto)) as HTMLButtonElement;
  }

  it('carga las pendientes al iniciar', () => {
    expect(listar).toHaveBeenCalledWith('pendiente');
    expect(html().textContent).toContain('nuevo@example.com');
  });

  it('cambiar de pestaña recarga con el estado elegido', () => {
    boton('Aprobadas').click();
    expect(listar).toHaveBeenLastCalledWith('aprobada');
  });

  it('aprobar refresca la lista', () => {
    aprobar.mockReturnValue(of(undefined));
    boton('Aprobar').click();
    expect(aprobar).toHaveBeenCalledWith('GMSABC123DEF45');
    expect(listar).toHaveBeenCalledTimes(2);
  });

  it('con doble clic en aprobar manda una sola petición y deshabilita los botones', () => {
    aprobar.mockReturnValue(new Subject());
    const aprobarBoton = boton('Aprobar');
    aprobarBoton.click();
    aprobarBoton.click();
    fixture.detectChanges();
    expect(aprobar).toHaveBeenCalledTimes(1);
    expect(boton('Aprobar').disabled).toBe(true);
  });

  it('rechazar exige un motivo no vacío', () => {
    boton('Rechazar').click();
    fixture.detectChanges();
    boton('Confirmar rechazo').click();
    fixture.detectChanges();
    expect(rechazar).not.toHaveBeenCalled();
    expect(html().querySelector('[role="alert"]')).not.toBeNull();
  });

  it('rechazar con motivo llama al servicio y refresca', () => {
    rechazar.mockReturnValue(of(undefined));
    boton('Rechazar').click();
    fixture.detectChanges();
    const campo = html().querySelector<HTMLInputElement>('input[name="motivo"]')!;
    campo.value = 'Cédula no verificable';
    campo.dispatchEvent(new Event('input'));
    boton('Confirmar rechazo').click();
    expect(rechazar).toHaveBeenCalledWith('GMSABC123DEF45', 'Cédula no verificable');
    expect(listar).toHaveBeenCalledTimes(2);
  });

  it('un 409 muestra el mensaje y refresca la lista', () => {
    aprobar.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 409, error: { msg: 'La solicitud ya fue revisada' } })));
    boton('Aprobar').click();
    fixture.detectChanges();
    expect(html().querySelector('[role="alert"]')?.textContent).toContain('La solicitud ya fue revisada');
    expect(listar).toHaveBeenCalledTimes(2);
  });
});
