import { ComponentFixture, TestBed } from '@angular/core/testing';

import { NuevoIndiceLawtonComponent } from './nuevo-indice-lawton.component';

describe('NuevoIndiceLawtonComponent', () => {
  let component: NuevoIndiceLawtonComponent;
  let fixture: ComponentFixture<NuevoIndiceLawtonComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [NuevoIndiceLawtonComponent]
    });
    fixture = TestBed.createComponent(NuevoIndiceLawtonComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
