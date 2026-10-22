import { TestBed } from '@angular/core/testing';

import { IndiceKatzService } from './indice-katz.service';

describe('IndiceKatzService', () => {
  let service: IndiceKatzService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(IndiceKatzService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
