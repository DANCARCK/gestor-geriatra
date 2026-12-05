import { TestBed } from '@angular/core/testing';
import { FormularioRechazo } from './formulario-rechazo';

describe('FormularioRechazo', () => {
  it('emite el motivo escrito al confirmar y avisa al cancelar', async () => {
    const fixture = TestBed.createComponent(FormularioRechazo);
    const confirmados: string[] = [];
    let cancelado = 0;
    fixture.componentInstance.confirmar.subscribe((motivo) => confirmados.push(motivo));
    fixture.componentInstance.cancelar.subscribe(() => cancelado++);
    await fixture.whenStable();
    const html = fixture.nativeElement as HTMLElement;
    const campo = html.querySelector<HTMLInputElement>('input[name="motivo"]')!;
    campo.value = 'Cédula no verificable';
    campo.dispatchEvent(new Event('input'));
    const botones = Array.from(html.querySelectorAll('button'));
    botones[0].click();
    botones[1].click();
    expect(confirmados).toEqual(['Cédula no verificable']);
    expect(cancelado).toBe(1);
  });
});
