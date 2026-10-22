import { TestBed } from '@angular/core/testing';

import { CerosKatzService } from './ceros-katz.service';

describe('CerosKatzService', () => {
  let service: CerosKatzService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(CerosKatzService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
