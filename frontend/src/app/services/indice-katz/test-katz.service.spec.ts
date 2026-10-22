import { TestBed } from '@angular/core/testing';

import { TestKatzService } from './test-katz.service';

describe('TestKatzService', () => {
  let service: TestKatzService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(TestKatzService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
