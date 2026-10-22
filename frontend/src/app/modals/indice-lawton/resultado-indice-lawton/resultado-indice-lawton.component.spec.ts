import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ResultadoIndiceLawtonComponent } from './resultado-indice-lawton.component';

describe('ResultadoIndiceLawtonComponent', () => {
  let component: ResultadoIndiceLawtonComponent;
  let fixture: ComponentFixture<ResultadoIndiceLawtonComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [ResultadoIndiceLawtonComponent]
    });
    fixture = TestBed.createComponent(ResultadoIndiceLawtonComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
