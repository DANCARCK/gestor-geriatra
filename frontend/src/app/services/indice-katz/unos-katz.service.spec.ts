import { TestBed } from '@angular/core/testing';

import { UnosKatzService } from './unos-katz.service';

describe('UnosKatzService', () => {
  let service: UnosKatzService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(UnosKatzService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
