import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LawtonScreenComponent } from './lawton-screen.component';

describe('LawtonScreenComponent', () => {
  let component: LawtonScreenComponent;
  let fixture: ComponentFixture<LawtonScreenComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [LawtonScreenComponent]
    });
    fixture = TestBed.createComponent(LawtonScreenComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
