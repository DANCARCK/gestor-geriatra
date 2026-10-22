import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ResultadoIndiceComponent } from './resultado-indice.component';

describe('ResultadoIndiceComponent', () => {
  let component: ResultadoIndiceComponent;
  let fixture: ComponentFixture<ResultadoIndiceComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [ResultadoIndiceComponent]
    });
    fixture = TestBed.createComponent(ResultadoIndiceComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
