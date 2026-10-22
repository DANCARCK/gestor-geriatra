import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GenerarLawtonComponent } from './generar-lawton.component';

describe('GenerarLawtonComponent', () => {
  let component: GenerarLawtonComponent;
  let fixture: ComponentFixture<GenerarLawtonComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [GenerarLawtonComponent]
    });
    fixture = TestBed.createComponent(GenerarLawtonComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
