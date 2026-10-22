import { TestBed } from '@angular/core/testing';

import { TestLawtonService } from './test-lawton.service';

describe('TestLawtonService', () => {
  let service: TestLawtonService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(TestLawtonService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
