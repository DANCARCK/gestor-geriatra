import { ComponentFixture, TestBed } from '@angular/core/testing';

import { InformeGeriatricoComponent } from './informe-geriatrico.component';

describe('InformeGeriatricoComponent', () => {
  let component: InformeGeriatricoComponent;
  let fixture: ComponentFixture<InformeGeriatricoComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [InformeGeriatricoComponent]
    });
    fixture = TestBed.createComponent(InformeGeriatricoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
