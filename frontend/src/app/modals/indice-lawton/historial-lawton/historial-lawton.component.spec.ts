import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HistorialLawtonComponent } from './historial-lawton.component';

describe('HistorialLawtonComponent', () => {
  let component: HistorialLawtonComponent;
  let fixture: ComponentFixture<HistorialLawtonComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [HistorialLawtonComponent]
    });
    fixture = TestBed.createComponent(HistorialLawtonComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
