import { TestBed } from '@angular/core/testing';

import { CerosLawtonService } from './ceros-lawton.service';

describe('CerosLawtonService', () => {
  let service: CerosLawtonService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(CerosLawtonService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
