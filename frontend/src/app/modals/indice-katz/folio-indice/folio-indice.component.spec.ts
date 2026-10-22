import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FolioIndiceComponent } from './folio-indice.component';

describe('FolioIndiceComponent', () => {
  let component: FolioIndiceComponent;
  let fixture: ComponentFixture<FolioIndiceComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [FolioIndiceComponent]
    });
    fixture = TestBed.createComponent(FolioIndiceComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
