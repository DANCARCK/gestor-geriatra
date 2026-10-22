import { TestBed } from '@angular/core/testing';

import { UnosLawtonService } from './unos-lawton.service';

describe('UnosLawtonService', () => {
  let service: UnosLawtonService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(UnosLawtonService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
