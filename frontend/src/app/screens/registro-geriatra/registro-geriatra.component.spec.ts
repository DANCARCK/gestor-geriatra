import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RegistroGeriatraComponent } from './registro-geriatra.component';

describe('RegistroGeriatraComponent', () => {
  let component: RegistroGeriatraComponent;
  let fixture: ComponentFixture<RegistroGeriatraComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [RegistroGeriatraComponent]
    });
    fixture = TestBed.createComponent(RegistroGeriatraComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
