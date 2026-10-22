import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HistoricoLawtonComponent } from './historico-lawton.component';

describe('HistoricoLawtonComponent', () => {
  let component: HistoricoLawtonComponent;
  let fixture: ComponentFixture<HistoricoLawtonComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [HistoricoLawtonComponent]
    });
    fixture = TestBed.createComponent(HistoricoLawtonComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
