import { ComponentFixture, TestBed } from '@angular/core/testing';

import { NuevoIndiceComponent } from './nuevo-indice.component';

describe('NuevoIndiceComponent', () => {
  let component: NuevoIndiceComponent;
  let fixture: ComponentFixture<NuevoIndiceComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [NuevoIndiceComponent]
    });
    fixture = TestBed.createComponent(NuevoIndiceComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
