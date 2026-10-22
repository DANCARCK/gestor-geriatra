import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GenerarKatzComponent } from './generar-katz.component';

describe('GenerarKatzComponent', () => {
  let component: GenerarKatzComponent;
  let fixture: ComponentFixture<GenerarKatzComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [GenerarKatzComponent]
    });
    fixture = TestBed.createComponent(GenerarKatzComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
