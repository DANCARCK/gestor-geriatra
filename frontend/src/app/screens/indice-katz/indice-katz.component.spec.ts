import { ComponentFixture, TestBed } from '@angular/core/testing';

import { IndiceKATZComponent } from './indice-katz.component';

describe('IndiceKATZComponent', () => {
  let component: IndiceKATZComponent;
  let fixture: ComponentFixture<IndiceKATZComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [IndiceKATZComponent]
    });
    fixture = TestBed.createComponent(IndiceKATZComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
