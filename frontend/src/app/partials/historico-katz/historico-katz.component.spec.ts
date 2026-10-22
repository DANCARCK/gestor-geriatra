import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HistoricoKatzComponent } from './historico-katz.component';

describe('HistoricoKatzComponent', () => {
  let component: HistoricoKatzComponent;
  let fixture: ComponentFixture<HistoricoKatzComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [HistoricoKatzComponent]
    });
    fixture = TestBed.createComponent(HistoricoKatzComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
