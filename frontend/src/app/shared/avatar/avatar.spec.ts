import { TestBed } from '@angular/core/testing';
import { Avatar } from './avatar';

describe('Avatar', () => {
  it('muestra las siglas con el tamaño pedido', async () => {
    const fixture = TestBed.createComponent(Avatar);
    fixture.componentRef.setInput('siglas', 'MR');
    fixture.componentRef.setInput('tamano', 40);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain('MR');
    expect(host.style.width).toBe('40px');
  });
});
