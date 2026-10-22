import { TestBed } from '@angular/core/testing';

import { GeriatraService } from './geriatra.service';

describe('GeriatraService', () => {
  let service: GeriatraService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(GeriatraService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
