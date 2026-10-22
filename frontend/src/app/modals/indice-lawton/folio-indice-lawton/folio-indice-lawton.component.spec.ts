import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FolioIndiceLawtonComponent } from './folio-indice-lawton.component';

describe('FolioIndiceLawtonComponent', () => {
  let component: FolioIndiceLawtonComponent;
  let fixture: ComponentFixture<FolioIndiceLawtonComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [FolioIndiceLawtonComponent]
    });
    fixture = TestBed.createComponent(FolioIndiceLawtonComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
