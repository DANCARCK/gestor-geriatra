import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ControlSegmentado, OpcionSegmentada } from './control-segmentado';

const OPCIONES: readonly OpcionSegmentada<'a' | 'b'>[] = [
  { valor: 'a', titulo: 'Uno' },
  { valor: 'b', titulo: 'Dos' },
];

@Component({ imports: [ControlSegmentado], template: '<app-control-segmentado [opciones]="opciones" [(valor)]="valor" />' })
class Anfitrion {
  readonly opciones = OPCIONES;
  readonly valor = signal<'a' | 'b'>('a');
}

describe('ControlSegmentado', () => {
  it('marca la opción activa y cambia el valor al pulsar otra', async () => {
    const fixture = TestBed.createComponent(Anfitrion);
    await fixture.whenStable();
    const botones = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('button'));
    expect(botones[0].getAttribute('aria-pressed')).toBe('true');
    botones[1].click();
    await fixture.whenStable();
    expect(fixture.componentInstance.valor()).toBe('b');
    expect(botones[1].getAttribute('aria-pressed')).toBe('true');
  });
});
